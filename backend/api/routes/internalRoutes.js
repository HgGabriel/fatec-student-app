/**
 * Rotas internas — chamadas server-to-server (n8n).
 * Protegidas por X-Internal-Token via middleware internalAuth.
 *
 * @module routes/internalRoutes
 */

const express = require("express");
const router = express.Router();
const internalAuth = require("../middlewares/internalAuth");
const internalController = require("../controllers/internalController");

router.use(internalAuth);

router.get("/students/enrollments", internalController.listEnrollments);
router.get(
  "/students/:studentId/subjects/:subjectId/diagnostic",
  internalController.getDiagnostic
);
router.post("/study-plans", internalController.createStudyPlan);
router.post("/notifications/push", internalController.sendNotification);

module.exports = router;
