const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const User = require('../models/User');

// Upload a certificate (Instructor only)
exports.uploadCertificate = async (req, res) => {
    try {
        const { courseId, studentId } = req.body;
        
        // Validation
        if (!req.file) {
            return res.status(400).json({ msg: 'No certificate file uploaded' });
        }
        
        // Verify Course ownership
        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ msg: 'Course not found' });
        if (course.instructor.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'Not authorized to issue certificates for this course' });
        }

        // Verify Student
        const student = await User.findById(studentId);
        if (!student) return res.status(404).json({ msg: 'Student not found' });

        // Check if already exists
        let certificate = await Certificate.findOne({ student: studentId, course: courseId });
        
        if (certificate) {
            // Update existing (replace image)
            certificate.certificateUrl = req.file.path;
            certificate.publicId = req.file.filename;
            certificate.issueDate = Date.now();
            await certificate.save();
        } else {
            // Create New
            certificate = new Certificate({
                student: studentId,
                course: courseId,
                instructor: req.user.id,
                certificateUrl: req.file.path,
                publicId: req.file.filename
            });
            await certificate.save();
        }

        res.json(certificate);

    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};

// Get certificates for logged in student
exports.getMyCertificates = async (req, res) => {
    try {
        const certificates = await Certificate.find({ student: req.user.id })
            .populate('course', 'title')
            .populate('instructor', 'name')
            .sort({ issueDate: -1 });
        res.json(certificates);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};

// Check specific certificate (Instructor view)
exports.checkCertificate = async (req, res) => {
     try {
        const { courseId, studentId } = req.params;
        const certificate = await Certificate.findOne({ course: courseId, student: studentId });
        if (!certificate) return res.json({ exists: false });
        res.json({ exists: true, certificate });
     } catch (err) {
         console.error(err);
         res.status(500).send('Server error');
     }
};

// Delete certificate (Instructor only)
exports.deleteCertificate = async (req, res) => {
    try {
        const { certificateId } = req.params;
        
        const certificate = await Certificate.findById(certificateId);
        if (!certificate) return res.status(404).json({ msg: 'Certificate not found' });
        
        // Ownership check
        if (certificate.instructor.toString() !== req.user.id) {
             return res.status(403).json({ msg: 'Not authorized to delete this certificate' });
        }
        
        await Certificate.findByIdAndDelete(certificateId);
        res.json({ msg: 'Certificate deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};
