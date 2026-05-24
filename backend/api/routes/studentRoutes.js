const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const auth = require("../middlewares/auth");
const studentCheck = require("../middlewares/studentCheck");

// Rota para obter dados do aluno autenticado (requer autenticação)
router.get("/", auth, studentController.getStudentData);

router.get("/all", auth, studentController.getAllStudents);
router.get("/:id", auth, studentController.getStudentById);
router.post("/", auth, studentController.createStudent);
router.put("/:id", auth, studentController.updateStudent);
router.delete("/:id", auth, studentController.deleteStudent);

module.exports = router;
