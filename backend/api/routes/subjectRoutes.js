const express = require('express');
const router = express.Router();
const subjectController = require('../controllers/subjectController');
const auth = require('../middlewares/auth');

router.post('/', auth, subjectController.createSubject);
router.get('/', auth, subjectController.getAllSubjects);

module.exports = router;