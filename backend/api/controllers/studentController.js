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

// Recupera os dados do aluno autenticado
exports.getStudentData = async (req, res) => {
  console.log("\n========================================");
  console.log("📥 [STUDENT] INÍCIO getStudentData");
  console.log("🕐 [STUDENT] Timestamp:", new Date().toISOString());
  console.log("🔍 [STUDENT] URL:", req.originalUrl);
  console.log("🔍 [STUDENT] Method:", req.method);
  console.log("========================================\n");

  // Log ANTES do try para garantir que sempre aparece
  console.log("🔍 [STUDENT] req.user (ANTES DO TRY):", req.user);
  console.log("🔍 [STUDENT] Tipo de req.user:", typeof req.user);

  try {
    console.log("📥 [STUDENT] Dentro do try-catch");
    console.log(
      "🔍 [STUDENT] req.user (DENTRO DO TRY):",
      JSON.stringify(req.user, null, 2)
    );
    console.log("🔍 [STUDENT] req.user existe?", !!req.user);
    console.log("🔍 [STUDENT] req.user.id:", req.user?.id);

    // Verifica se o usuário está autenticado
    if (!req.user) {
      console.error("❌ [STUDENT] req.user é undefined/null");
      return res.status(401).json({
        message: "Autenticação necessária. Token não fornecido ou inválido.",
      });
    }

    if (!req.user.id) {
      console.error("❌ [STUDENT] req.user existe mas req.user.id é undefined");
      console.error("❌ [STUDENT] Conteúdo de req.user:", req.user);
      return res
        .status(401)
        .json({ message: "ID do usuário não encontrado no token." });
    }

    console.log(
      "✅ [STUDENT] Autenticação OK. Buscando usuário com ID:",
      req.user.id
    );

    // O ID do usuário é extraído do token JWT pelo middleware de autenticação
    // e está disponível em req.user.id
    // O middleware studentCheck garante que o usuário só pode acessar seus próprios dados.
    const student = await User.findById(req.user.id)
      .select("-senha -cpf") // Exclui campos sensíveis
      .populate("curso") // Popula o campo curso (referência)
      .populate("materias.materia"); // Popula as matérias matriculadas (referência dentro de um array)

    if (!student) {
      console.error("❌ [STUDENT] Aluno não encontrado no banco de dados");
      return res.status(404).json({ message: "Aluno não encontrado." });
    }

    console.log("✅ [STUDENT] Aluno encontrado:", student.nome);
    console.log("📊 [STUDENT] Calculando dados agregados...");

    // Calcular dados agregados
    let totalNotas = 0;
    let countNotas = 0;
    let totalAulas = 0;
    let totalFaltas = 0;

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
      }

      // Calcular frequência e faltas
      if (materiaMatriculada.presenca) {
        totalAulas += materiaMatriculada.presenca.aulasTotais || 0;
        totalFaltas += materiaMatriculada.presenca.faltas || 0;
      }
    });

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
      courseProgress: student.progressoCurso || 0,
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
      })),
    };

    console.log("✅ [STUDENT] Resposta preparada com sucesso");
    console.log(
      "📤 [STUDENT] Enviando resposta:",
      JSON.stringify(response, null, 2)
    );

    res.json(response);
  } catch (err) {
    console.error("\n========================================");
    console.error("❌ [STUDENT] ERRO CAPTURADO");
    console.error("❌ [STUDENT] Mensagem:", err.message);
    console.error("❌ [STUDENT] Stack:", err.stack);
    console.error("❌ [STUDENT] req.user no catch:", req.user);
    console.error("========================================\n");
    res.status(500).json({ message: "Erro no servidor", error: err.message });
  }
};

exports.getAllStudents = async (req, res) => {
  try {
    // Busca todos os documentos onde a role é 'aluno'
    const students = await User.find({ role: "aluno" })
      .select("-senha") // Exclui campos sensíveis para a listagem (mantendo CPF para edição)
      .populate("curso", "nome"); // Popula apenas o nome do curso para ser mais leve

    res.json(students);
  } catch (err) {
    console.error("Erro ao buscar a lista de alunos:", err.message);
    res.status(500).send("Erro no servidor");
  }
};

exports.createStudent = async (req, res) => {
  const { nome, email, cpf, senha, ra } = req.body;

  // Validação básica
  if (!nome || !email || !cpf || !senha || !ra) {
    return res
      .status(400)
      .json({ message: "Todos os campos são obrigatórios." });
  }

  // Remove caracteres não numéricos do CPF
  const cpfLimpo = cpf.replace(/\D/g, "");

  try {
    // Verifica se o aluno já existe
    let student = await User.findOne({ cpf: cpfLimpo });
    if (student) {
      return res.status(400).json({ message: "Aluno já existe." });
    }

    // Cria um novo aluno
    student = new User({
      nome,
      email,
      cpf: cpfLimpo,
      senha,
      ra,
      role: "aluno",
    });

    await student.save();

    res.status(201).json({ message: "Aluno criado com sucesso." });
  } catch (err) {
    console.error("Erro ao criar aluno:", err.message);
    res.status(500).send("Erro no servidor");
  }
};

exports.updateStudent = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    const student = await User.findById(id);

    if (!student) {
      return res.status(404).json({ message: "Aluno não encontrado." });
    }

    // Atualiza os campos fornecidos
    Object.keys(updates).forEach((key) => {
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
      } else {
        student[key] = updates[key];
      }
    });

    // O middleware pre('save') vai lidar com o hash da senha se ela foi modificada
    await student.save();

    // Retorna o aluno atualizado sem campos sensíveis
    const studentResponse = await User.findById(id).select("-senha -cpf");

    res.json(studentResponse);
  } catch (err) {
    console.error("Erro ao atualizar aluno:", err.message);
    res.status(500).send("Erro no servidor");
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
    res.status(500).send("Erro no servidor");
  }
};
