/**
 * Recupera os dados do aluno autenticado.
 * O ID do usuário é extraído do token JWT pelo middleware de autenticação
 * e está disponível em req.user.id. O middleware studentCheck garante que
 * o usuário só pode acessar seus próprios dados.
 *
 * @async
 * @function getStudentData
 * @param {Object} req - Objeto de requisição Express, contendo o usuário autenticado em req.user.
 * @param {Object} res - Objeto de resposta Express.
 * @returns {Promise<void>} Retorna os dados do aluno autenticado ou um erro.
 */

/**
 * Cria um novo aluno.
 *
 * @async
 * @function createStudent
 * @param {Object} req - Objeto de requisição Express, contendo os dados do aluno no corpo da requisição.
 * @param {Object} res - Objeto de resposta Express.
 * @returns {Promise<void>} Retorna uma mensagem de sucesso ou erro.
 */

const User = require("../models/User");
const { parsePagination, buildEnvelope } = require("../utils/pagination");

const IS_DEV = process.env.NODE_ENV !== "production";
const errorBody = (message, err) => ({
  message,
  ...(IS_DEV && err && { error: err.message }),
});

// Recupera os dados do aluno autenticado
exports.getStudentData = async (req, res) => {
  try {
    // Verifica se o usuário está autenticado
    // (middleware auth.js já bloqueia antes de chegar aqui, mas verificamos por segurança)
    if (!req.user) {
      return res.status(401).json({
        message: "Autenticação necessária. Token não fornecido ou inválido.",
      });
    }

    if (!req.user.id) {
      return res
        .status(401)
        .json({ message: "ID do usuário não encontrado no token." });
    }

    // O ID do usuário é extraído do token JWT pelo middleware de autenticação
    // e está disponível em req.user.id
    // O middleware studentCheck garante que o usuário só pode acessar seus próprios dados.
    const student = await User.findById(req.user.id)
      .select("-senha -cpf") // Exclui campos sensíveis
      .populate("curso") // Popula o campo curso (referência)
      .populate({
        path: "materias.materia",           // Popula cada Subject matriculado
        populate: {
          path: "professor",                // Populate aninhado: Subject.professor → Professor
          select: "nome email",
        },
      });

    if (!student) {
      return res.status(404).json({ message: "Aluno não encontrado." });
    }

    // Calcular dados agregados
    let totalNotas = 0;
    let countNotas = 0;
    let totalAulas = 0;
    let totalFaltas = 0;
    let materiasCompletas = 0;

    // Iterar sobre todas as matérias para calcular agregados
    student.materias.forEach((materiaMatriculada) => {
      // Calcular média geral - somar todas as notas não-null
      const notas = materiaMatriculada.notas;
      if (notas) {
        ["P1", "P2", "T", "P3"].forEach((tipo) => {
          if (notas[tipo] !== null && notas[tipo] !== undefined) {
            totalNotas += notas[tipo];
            countNotas++;
          }
        });

        // PRD 04: matéria conta como completa quando P1, P2 e P3 estão presentes.
        if (
          notas.P1 !== null && notas.P1 !== undefined &&
          notas.P2 !== null && notas.P2 !== undefined &&
          notas.P3 !== null && notas.P3 !== undefined
        ) {
          materiasCompletas++;
        }
      }

      // Calcular frequência e faltas
      if (materiaMatriculada.presenca) {
        totalAulas += materiaMatriculada.presenca.aulasTotais || 0;
        totalFaltas += materiaMatriculada.presenca.faltas || 0;
      }
    });

    // PRD 04: progressoCurso calculado on-the-fly (campo removido do schema User).
    const progressoCurso =
      student.materias.length > 0
        ? Math.round((materiasCompletas / student.materias.length) * 100)
        : 0;

    // Calcular média geral (ignorando notas null)
    const averageGrade =
      countNotas > 0 ? parseFloat((totalNotas / countNotas).toFixed(2)) : 0;

    // Calcular taxa de frequência (percentual de presença)
    const attendanceRate =
      totalAulas > 0
        ? parseFloat(
            (((totalAulas - totalFaltas) / totalAulas) * 100).toFixed(2)
          )
        : 0;

    // Mapear campos para formato do frontend
    const response = {
      name: student.nome,
      ra: student.ra,
      email: student.email,
      profilePhoto: student.fotoPerfil || "",
      courseProgress: progressoCurso,
      courseName: student.curso ? student.curso.nome : "",
      averageGrade: averageGrade,
      attendanceRate: attendanceRate,
      totalAbsences: totalFaltas,
      totalSubjects: student.materias.length,
      subjects: student.materias.map((materiaMatriculada) => ({
        subject: {
          name: materiaMatriculada.materia
            ? materiaMatriculada.materia.nome
            : "",
          code: materiaMatriculada.materia
            ? materiaMatriculada.materia.codigo
            : "",
        },
        grades: {
          P1: materiaMatriculada.notas?.P1 ?? null,
          P2: materiaMatriculada.notas?.P2 ?? null,
          T: materiaMatriculada.notas?.T ?? null,
          P3: materiaMatriculada.notas?.P3 ?? null,
        },
        attendance: {
          totalClasses: materiaMatriculada.presenca?.aulasTotais || 0,
          absences: materiaMatriculada.presenca?.faltas || 0,
        },
        professor: materiaMatriculada.materia?.professor?.nome || "",
        // Campos de matrícula adicionados em PRD 03
        status: materiaMatriculada.status || "ativo",
        dataMatricula: materiaMatriculada.dataMatricula || null,
        dataConclusao: materiaMatriculada.dataConclusao || null,
      })),
    };

    res.json(response);
  } catch (err) {
    // B-3: não loga req.user nem response completo para evitar vazamento de PII
    console.error("Erro em getStudentData:", err.message);
    res.status(500).json(errorBody("Erro no servidor", err));
  }
};

// PRD 04: índice `role: 1` removido por baixa seletividade no caso geral.
// Esta query faz collection scan intencional — endpoint admin, não está no
// hot path. Se volume de users > 100k, revisar adicionando índice composto
// `{role: 1, nome: 1}` ou paginação cursor-based.
exports.getAllStudents = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { role } = req.query;

    const filter = {};
    if (role && role !== "all") {
      filter.role = role;
    } else if (!role) {
      filter.role = "aluno";
    }

    const [students, total] = await Promise.all([
      User.find(filter)
        .select("-senha")
        .populate("curso", "nome")
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json(buildEnvelope(students, total, page, limit));
  } catch (err) {
    console.error("Erro ao buscar a lista de alunos:", err.message);
    res.status(500).json(errorBody("Erro no servidor", err));
  }
};

exports.createStudent = async (req, res) => {
  const { nome, email, cpf, senha, ra, role } = req.body;
  const userRole = role || "aluno";

  // Validação básica
  // RA é obrigatório apenas para alunos
  if (!nome || !email || !cpf || !senha || (userRole === "aluno" && !ra)) {
    return res
      .status(400)
      .json({ message: "Todos os campos são obrigatórios." });
  }

  // Remove caracteres não numéricos do CPF
  const cpfLimpo = cpf.replace(/\D/g, "");

  try {
    // Verifica se o usuário já existe
    let student = await User.findOne({ cpf: cpfLimpo });
    if (student) {
      return res.status(400).json({ message: "Usuário já existe." });
    }

    // Cria um novo usuário
    student = new User({
      nome,
      email,
      cpf: cpfLimpo,
      senha,
      ra,
      role: userRole,
      curso: req.body.curso || undefined,
      materias: req.body.materias || [],
      fotoPerfil: req.body.fotoPerfil || "",
      ...(userRole === "professor" && {
        departamento: req.body.departamento || "Computação",
      }),
    });

    await student.save();

    res.status(201).json({ message: "Usuário criado com sucesso." });
  } catch (err) {
    // Propaga statusCode setado pelos pre-save hooks (departamento, FKs)
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error("Erro ao criar usuário:", err.message);
    res.status(500).json(errorBody("Erro no servidor", err));
  }
};

// B-2: campos editáveis por um admin via PUT /api/students/:id
// role adicionado para permitir manipulação de perfis no api-tester
// departamento e ativo unificam metadados de professor diretamente em User (eliminou Professor collection)
const ALLOWED_STUDENT_UPDATES = ['nome', 'email', 'fotoPerfil', 'senha', 'ra', 'cpf', 'role', 'curso', 'materias', 'departamento', 'ativo'];

exports.updateStudent = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const student = await User.findById(id);

    if (!student) {
      return res.status(404).json({ message: "Aluno não encontrado." });
    }

    // B-2: filtrar apenas campos da allowlist antes de aplicar
    Object.keys(updates)
      .filter((key) => ALLOWED_STUDENT_UPDATES.includes(key))
      .forEach((key) => {
        // Ignora senha se for vazia, nula ou undefined para evitar hash de string vazia
        if (
          key === "senha" &&
          (updates[key] === "" ||
            updates[key] === null ||
            updates[key] === undefined)
        ) {
          return;
        }

        // Se for CPF, remove caracteres não numéricos
        if (key === "cpf") {
          student[key] = updates[key].replace(/\D/g, "");
        } else if (key === "curso") {
          student[key] = updates[key] ? updates[key] : undefined;
        } else {
          student[key] = updates[key];
        }
      });

    // Garante que departamento seja preenchido ao virar professor (preserva default histórico)
    if (student.role === "professor" && !student.departamento) {
      student.departamento = "Computação";
    }

    // O middleware pre('save') vai lidar com o hash da senha se ela foi modificada
    await student.save();

    // Retorna o aluno atualizado sem campos sensíveis
    const studentResponse = await User.findById(id).select("-senha -cpf");

    res.json(studentResponse);
  } catch (err) {
    // Propaga statusCode setado pelos pre-save hooks
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error("Erro ao atualizar aluno:", err.message);
    res.status(500).json(errorBody("Erro no servidor", err));
  }
};

exports.deleteStudent = async (req, res) => {
  const { id } = req.params;

  try {
    const student = await User.findByIdAndDelete(id);

    if (!student) {
      return res.status(404).json({ message: "Aluno não encontrado." });
    }

    res.json({ message: "Aluno removido com sucesso." });
  } catch (err) {
    console.error("Erro ao remover aluno:", err.message);
    res.status(500).json(errorBody("Erro no servidor", err));
  }
};

exports.getStudentById = async (req, res) => {
  const { id } = req.params;
  try {
    const student = await User.findById(id)
      .select("-senha")
      .populate("curso")
      .populate("materias.materia");

    if (!student) {
      return res.status(404).json({ message: "Usuário não encontrado." });
    }

    const response = student.toObject();

    if (student.role === "professor") {
      // departamento e ativo já vêm no documento User; basta complementar com subjectsTaught
      const Subject = require("../models/Subject");
      response.subjectsTaught = await Subject
        .find({ professor: student._id })
        .select("nome codigo semestre");
    }

    res.json(response);
  } catch (err) {
    console.error("Erro ao buscar detalhes do usuário:", err.message);
    res.status(500).json(errorBody("Erro no servidor", err));
  }
};

