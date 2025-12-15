const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');

const { parser } = require('../config/cloudinaryConfig');

// Middleware to check if admin
const checkAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Access denied' });
    next();
};

router.post('/create-instructor', auth, checkAdmin, parser.single('avatar'), adminController.createInstructor);
router.get('/analytics', auth, checkAdmin, adminController.getAnalytics);
router.get('/analytics/sales', auth, checkAdmin, adminController.getSalesAnalytics);
router.get('/instructors', auth, checkAdmin, adminController.getAllInstructors);
router.get('/students', auth, checkAdmin, adminController.getAllStudents);
router.get('/applications', auth, checkAdmin, adminController.getInstructorApplications);
router.put('/applications/:id/approve', auth, checkAdmin, adminController.approveInstructorApplication);
router.put('/users/:id', auth, checkAdmin, parser.single('avatar'), adminController.updateUser);
router.put('/courses/:id/feature', auth, checkAdmin, adminController.toggleFeaturedCourse);
router.delete('/courses/:id', auth, checkAdmin, adminController.deleteCourse);

module.exports = router;
