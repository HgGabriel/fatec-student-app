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
