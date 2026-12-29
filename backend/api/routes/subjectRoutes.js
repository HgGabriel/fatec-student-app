const express = require('express');
const router = express.Router();
const subjectController = require('../controllers/subjectController');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/requireRole');

router.post('/', auth, requireRole('admin'), subjectController.createSubject);
router.get('/', auth, subjectController.getAllSubjects);

module.exports = router;