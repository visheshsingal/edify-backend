const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

const auth = require('../middleware/auth');

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/me', auth, authController.getMe);
router.post('/apply-instructor', auth, authController.applyForInstructor);
router.get('/application-status', auth, authController.getApplicationStatus);

module.exports = router;
