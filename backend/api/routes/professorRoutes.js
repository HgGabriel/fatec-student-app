const express = require('express');
const router = express.Router();
const professorController = require('../controllers/professorController');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/requireRole');

router.get('/', auth, professorController.getAllProfessors);
router.get('/me/students', auth, requireRole('professor'), professorController.getMyStudents);

module.exports = router;
