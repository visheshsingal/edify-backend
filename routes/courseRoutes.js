const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const auth = require('../middleware/auth');
const { parser } = require('../config/cloudinaryConfig');

router.get('/', courseController.getAllCourses);

// Instructor Routes (Specific routes must come before generic :id routes)
router.get('/instructor/analytics', auth, courseController.getInstructorAnalytics);
router.get('/instructor/analytics/sales', auth, courseController.getInstructorSalesAnalytics);
router.get('/instructor/students', auth, courseController.getInstructorStudents);

router.get('/:id', auth, courseController.getCourseById); // Using auth to check enrollment status inside controller

// Create Course (Instructor only - handled in controller), Thumbnail upload
router.post('/', auth, parser.single('thumbnail'), courseController.createCourse);

// Update Course
router.put('/:id', auth, parser.single('thumbnail'), courseController.updateCourse);

// Add Video
router.post('/:id/videos', auth, parser.single('video'), courseController.addVideoToCourse);

// Edit/Delete Video
router.put('/:courseId/videos/:videoId', auth, courseController.updateVideoInCourse);
router.delete('/:courseId/videos/:videoId', auth, courseController.deleteVideoFromCourse);


module.exports = router;
