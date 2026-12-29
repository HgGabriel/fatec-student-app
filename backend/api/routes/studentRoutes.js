const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const auth = require("../middlewares/auth");
const requireRole = require("../middlewares/requireRole");

// Rota para obter dados do aluno autenticado (requer autenticação)
router.get("/", auth, studentController.getStudentData);

// Daqui para baixo só admin: são dados de outros usuários, e o corpo de POST e PUT
// aceita `role`, então sem a checagem um aluno poderia se promover a admin.
router.get("/all", auth, requireRole("admin"), studentController.getAllStudents);
router.get("/:id", auth, requireRole("admin"), studentController.getStudentById);
router.post("/", auth, requireRole("admin"), studentController.createStudent);
router.put("/:id", auth, requireRole("admin"), studentController.updateStudent);
router.delete("/:id", auth, requireRole("admin"), studentController.deleteStudent);

module.exports = router;
