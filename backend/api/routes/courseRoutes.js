const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/requireRole');

router.get('/', auth, courseController.getAllCourses);
router.post('/', auth, requireRole('admin'), courseController.createCourse);

module.exports = router;