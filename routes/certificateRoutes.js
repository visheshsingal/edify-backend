const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');
const auth = require('../middleware/auth');
const { parser } = require('../config/cloudinaryConfig');

// Upload (Instructor)
router.post('/upload', auth, parser.single('certificate'), certificateController.uploadCertificate);

// Get My Certificates (Student)
router.get('/my-certificates', auth, certificateController.getMyCertificates);

// Check if certificate exists (Instructor)
router.get('/check/:courseId/:studentId', auth, certificateController.checkCertificate);

// Delete (Instructor)
router.delete('/:certificateId', auth, certificateController.deleteCertificate);

module.exports = router;
