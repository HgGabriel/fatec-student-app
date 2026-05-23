const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const auth = require('../middlewares/auth');

router.get('/', auth, courseController.getAllCourses);
router.post('/', auth, courseController.createCourse);

module.exports = router;