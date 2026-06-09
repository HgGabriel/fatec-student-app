/**
 * StudyPlan Routes
 *
 * Rotas do aluno autenticado para consultar planos de recuperação acadêmica.
 * Todas exigem JWT (req.user.id).
 *
 * @module routes/studyPlanRoutes
 *
 * Routes:
 * - GET  /study-plans      - Lista planos do aluno autenticado
 * - POST /study-plans      - Cria um plano sob demanda (gerado pelo chat de IA)
 * - GET  /study-plans/:id  - Detalha um plano e o marca como lido
 */

const express = require("express");
const router = express.Router();
const studyPlanController = require("../controllers/studyPlanController");
const auth = require("../middlewares/auth");

router.use(auth);

router.get("/", studyPlanController.listStudentPlans);
router.post("/", studyPlanController.createStudentPlan);
router.get("/:id", studyPlanController.getStudentPlan);

module.exports = router;
