const express = require('express');
const router = express.Router();
const professorController = require('../controllers/professorController');
const auth = require('../middlewares/auth');

router.get('/', auth, professorController.getAllProfessors);

module.exports = router;
