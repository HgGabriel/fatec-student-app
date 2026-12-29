const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const auth = require("../middlewares/auth");
const requireRole = require("../middlewares/requireRole");

// Rota para obter dados do aluno autenticado (requer autenticação)
router.get("/", auth, studentController.getStudentData);

router.get("/all", auth, studentController.getAllStudents);
router.get("/:id", auth, studentController.getStudentById);

// Criar, alterar e excluir usuários é só para admin. O corpo aceita `role`, então
// sem esta checagem um aluno logado poderia se promover a admin.
router.post("/", auth, requireRole("admin"), studentController.createStudent);
router.put("/:id", auth, requireRole("admin"), studentController.updateStudent);
router.delete("/:id", auth, requireRole("admin"), studentController.deleteStudent);

module.exports = router;
