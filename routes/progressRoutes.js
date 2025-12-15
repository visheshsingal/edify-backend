const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');
const auth = require('../middleware/auth');

// Track video progress (student)
router.post('/track', auth, progressController.trackProgress);

// Get student progress for a course
router.get('/course/:courseId/student/:studentId', auth, progressController.getStudentProgress);

// Get all students' progress for instructor
router.get('/instructor/students', auth, progressController.getInstructorStudentsProgress);

module.exports = router;
