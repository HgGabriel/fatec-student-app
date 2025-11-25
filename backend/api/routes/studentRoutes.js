const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const auth = require("../middlewares/auth");
const studentCheck = require("../middlewares/studentCheck");

// Rota para obter dados do aluno autenticado (requer autenticação)
router.get("/", auth, studentController.getStudentData);

// Rota para obter todos os alunos (sem autenticação para testes)
router.get("/all", studentController.getAllStudents);

// Rota para criar aluno (sem autenticação para permitir cadastro)
router.post("/", studentController.createStudent);

// Rota para atualizar aluno (sem autenticação para testes)
router.put("/:id", studentController.updateStudent);

// Rota para deletar aluno (sem autenticação para testes)
router.delete("/:id", studentController.deleteStudent);

module.exports = router;
