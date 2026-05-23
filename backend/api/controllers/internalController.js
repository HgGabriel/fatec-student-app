/**
 * Controller para endpoints internos (consumidos pelo n8n).
 *
 * Sem auth JWT — protegidos pelo middleware `internalAuth` via X-Internal-Token.
 *
 * @module controllers/internalController
 */

const User = require("../models/User");
const StudyPlan = require("../models/StudyPlan");
const thresholds = require("../config/thresholds");

// MVP: limita a 1 aluno durante desenvolvimento. Trocar/remover quando estabilizar.
const MVP_STUDENT_RA = process.env.MVP_STUDENT_RA || null;

/**
 * GET /api/internal/students/enrollments
 * Retorna pares { studentId, subjectId } para iteração no n8n.
 */
exports.listEnrollments = async (req, res) => {
  try {
    const filter = { role: "aluno" };
    if (MVP_STUDENT_RA) filter.ra = MVP_STUDENT_RA;

    const alunos = await User.find(filter).select("_id materias.materia").lean();

    const items = [];
    for (const aluno of alunos) {
      for (const m of aluno.materias || []) {
        if (m.materia) {
          items.push({
            studentId: aluno._id.toString(),
            subjectId: m.materia.toString(),
          });
        }
      }
    }

    return res.json({ items, total: items.length });
  } catch (err) {
    console.error("❌ [INTERNAL] listEnrollments:", err.message);
    return res.status(500).json({ message: "Erro no servidor" });
  }
};

/**
 * GET /api/internal/students/:studentId/subjects/:subjectId/diagnostic
 * Calcula média + frequência da disciplina e classifica o status.
 */
exports.getDiagnostic = async (req, res) => {
  const { studentId, subjectId } = req.params;

  try {
    const aluno = await User.findById(studentId)
      .select("nome materias")
      .populate("materias.materia");

    if (!aluno) {
      return res.status(404).json({ message: "Aluno não encontrado." });
    }

    const matricula = aluno.materias.find(
      (m) => m.materia && m.materia._id.toString() === subjectId
    );

    if (!matricula) {
      return res
        .status(404)
        .json({ message: "Aluno não está matriculado nesta disciplina." });
    }

    // Média da disciplina (ignora notas null)
    const notas = matricula.notas || {};
    const valores = ["P1", "P2", "T", "P3"]
      .map((k) => notas[k])
      .filter((v) => v !== null && v !== undefined);

    const media =
      valores.length > 0
        ? parseFloat(
            (valores.reduce((a, b) => a + b, 0) / valores.length).toFixed(2)
          )
        : 0;

    const aulasTotais = matricula.presenca?.aulasTotais || 0;
    const faltas = matricula.presenca?.faltas || 0;
    const frequencia =
      aulasTotais > 0
        ? parseFloat((((aulasTotais - faltas) / aulasTotais) * 100).toFixed(2))
        : 0;

    const status = thresholds.classify({ media, frequencia });

    return res.json({
      studentId: aluno._id.toString(),
      subjectId: matricula.materia._id.toString(),
      status,
      media,
      frequencia,
      faltas,
      aulasTotais,
      student: { _id: aluno._id, nome: aluno.nome },
      subject: {
        _id: matricula.materia._id,
        nome: matricula.materia.nome,
        codigo: matricula.materia.codigo,
        descricao: matricula.materia.descricao,
        cargaHoraria: matricula.materia.cargaHoraria,
      },
    });
  } catch (err) {
    console.error("❌ [INTERNAL] getDiagnostic:", err.message);
    return res.status(500).json({ message: "Erro no servidor" });
  }
};

/**
 * POST /api/internal/study-plans
 * Cria documento StudyPlan a partir do payload do n8n.
 */
exports.createStudyPlan = async (req, res) => {
  try {
    const plan = new StudyPlan(req.body);
    await plan.save();
    return res.status(201).json(plan);
  } catch (err) {
    console.error("❌ [INTERNAL] createStudyPlan:", err.message);
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    return res.status(500).json({ message: "Erro no servidor" });
  }
};
