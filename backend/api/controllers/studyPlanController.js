/**
 * StudyPlan Controller
 *
 * Endpoints do aluno autenticado para consultar os planos de recuperação
 * acadêmica gerados pelo fluxo n8n. Todas as operações são escopadas ao
 * estudante em `req.user.id`.
 *
 * @module controllers/studyPlanController
 */

const StudyPlan = require("../models/StudyPlan");
const User = require("../models/User");
const { computeSubjectDiagnostic } = require("../utils/diagnostic");

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

/**
 * GET /api/study-plans
 * Lista os planos do aluno autenticado, mais recentes primeiro.
 *
 * @async
 * @function listStudentPlans
 */
exports.listStudentPlans = async (req, res) => {
  try {
    const plans = await StudyPlan.find({ student: req.user.id })
      .populate("subject", "nome codigo")
      .sort({ createdAt: -1 });

    res.json(plans);
  } catch (err) {
    console.error("Erro ao buscar planos de estudo:", err.message);
    res.status(500).json({ message: "Erro no servidor", error: err.message });
  }
};

/**
 * GET /api/study-plans/:id
 * Retorna um plano do aluno autenticado e o marca como lido (`lidoEm`)
 * na primeira abertura.
 *
 * @async
 * @function getStudentPlan
 */
exports.getStudentPlan = async (req, res) => {
  try {
    const plan = await StudyPlan.findOne({
      _id: req.params.id,
      student: req.user.id,
    }).populate("subject", "nome codigo descricao cargaHoraria");

    if (!plan) {
      return res.status(404).json({ message: "Plano não encontrado." });
    }

    // Marca como lido na primeira visualização
    if (!plan.lidoEm) {
      plan.lidoEm = new Date();
      await plan.save();
    }

    res.json(plan);
  } catch (err) {
    console.error("Erro ao buscar plano de estudo:", err.message);
    if (err.name === "CastError") {
      return res.status(404).json({ message: "Plano não encontrado." });
    }
    res.status(500).json({ message: "Erro no servidor", error: err.message });
  }
};

/**
 * POST /api/study-plans
 * Cria um plano de estudo sob demanda para o aluno autenticado, gerado pelo
 * chat de IA. O texto (`diagnostico`, `topicos`, `acoes`, `cargaHoraria`) vem da
 * IA; já o `subject`, `snapshot` e `status` são derivados das notas/frequência
 * REAIS da matrícula do aluno no servidor (autoridade — não confia na IA).
 *
 * A disciplina é referenciada pelo `subjectCode`, pois o frontend não expõe o
 * ObjectId da disciplina.
 *
 * @async
 * @function createStudentPlan
 */
exports.createStudentPlan = async (req, res) => {
  try {
    const { subjectCode, diagnostico, topicos, acoes, cargaHoraria } = req.body;

    if (!subjectCode || !diagnostico || cargaHoraria == null) {
      return res.status(400).json({
        message: "Campos obrigatórios: subjectCode, diagnostico, cargaHoraria",
      });
    }

    const user = await User.findById(req.user.id)
      .select("materias")
      .populate("materias.materia", "nome codigo");

    if (!user) {
      return res.status(401).json({ message: "Usuário autenticado não encontrado." });
    }

    const matricula = (user.materias || []).find(
      (m) => m.materia && m.materia.codigo === subjectCode
    );

    if (!matricula) {
      return res
        .status(403)
        .json({ message: "Você não está matriculado nesta disciplina." });
    }

    const { media, frequencia, faltas, aulasTotais, status } =
      computeSubjectDiagnostic(matricula);

    const plan = new StudyPlan({
      student: req.user.id,
      subject: matricula.materia._id,
      status,
      diagnostico,
      topicos: Array.isArray(topicos) ? topicos : [],
      acoes: Array.isArray(acoes) ? acoes : [],
      cargaHoraria,
      snapshot: { media, frequencia, faltas, aulasTotais },
      geradoPor: "manual",
      modeloIA: GEMINI_MODEL,
    });

    await plan.save();
    await plan.populate("subject", "nome codigo");

    res.status(201).json(plan);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    console.error("Erro ao criar plano de estudo:", err.message);
    res.status(500).json({ message: "Erro no servidor", error: err.message });
  }
};
