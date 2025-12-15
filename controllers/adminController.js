const User = require('../models/User');
const bcrypt = require('bcryptjs');
const InstructorApplication = require('../models/InstructorApplication');

exports.createInstructor = async (req, res) => {
  const { name, username, email, password, phoneNumber, qualification } = req.body;
  
  // Avatar from Multer
  let avatar = '';
  if (req.file) {
      avatar = req.file.path;
  }

  try {
    let user = await User.findOne({ username });
    if (user) return res.status(400).json({ msg: 'Username already exists' });
    
    if (email) {
        let emailExists = await User.findOne({ email });
        if (emailExists) return res.status(400).json({ msg: 'Email already exists' });
    }

    user = new User({ 
        name, 
        username, 
        email, 
        password, 
        role: 'instructor',
        phoneNumber,
        qualification,
        avatar
    });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    res.json({ msg: 'Instructor created successfully', user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.getAnalytics = async (req, res) => {
    try {
        const totalInstructors = await User.countDocuments({ role: 'instructor' });
        const totalStudents = await User.countDocuments({ role: 'user' });
        const courses = await require('../models/Course').find();
        const totalCourses = courses.length;
        const totalEnrollments = courses.reduce((acc, course) => acc + (course.enrolledStudents ? course.enrolledStudents.length : 0), 0);
        const totalEarnings = courses.reduce((acc, course) => acc + ((course.price || 0) * (course.enrolledStudents ? course.enrolledStudents.length : 0)), 0);

        res.json({
            totalInstructors,
            totalStudents,
            totalCourses,
            totalEnrollments,
            totalEarnings
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getAllInstructors = async (req, res) => {
    try {
        const instructors = await User.find({ role: 'instructor' }).select('-password');
        res.json(instructors);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getAllStudents = async (req, res) => {
    try {
        const Course = require('../models/Course');
        
        console.log('=== FETCHING ENROLLED STUDENTS ===');

        // Get all courses with enrollments
        const courses = await Course.find({}).lean();
        console.log(`Total courses in DB: ${courses.length}`);

        // Build enrollment map: studentId (as string) -> array of course titles
        const enrollmentMap = new Map();
        
        courses.forEach(course => {
            if (course.enrolledStudents && Array.isArray(course.enrolledStudents)) {
                course.enrolledStudents.forEach(studentId => {
                    // Convert ObjectId to string explicitly
                    const idString = studentId.toString();
                    
                    if (!enrollmentMap.has(idString)) {
                        enrollmentMap.set(idString, []);
                    }
                    enrollmentMap.get(idString).push(course.title);
                });
            }
        });

        console.log(`Enrollment map has ${enrollmentMap.size} unique student IDs`);
        console.log('Student IDs in map:', Array.from(enrollmentMap.keys()));

        // Get array of student IDs
        const studentIds = Array.from(enrollmentMap.keys());

        if (studentIds.length === 0) {
            console.log('No enrolled students found');
            return res.json([]);
        }

        // Fetch all users with these IDs
        const students = await User.find({ 
            _id: { $in: studentIds } 
        }).select('-password').lean();

        console.log(`Found ${students.length} users in database`);

        // Map students with their enrolled courses
        const result = students.map(student => {
            const studentIdStr = student._id.toString();
            const courses = enrollmentMap.get(studentIdStr) || [];
            
            console.log(`Student ${student.name} (${studentIdStr}): ${courses.length} courses`);

            return {
                _id: studentIdStr,
                name: student.name,
                email: student.email,
                role: student.role,
                enrolledCourses: courses
            };
        });

        console.log(`Returning ${result.length} students with enrollment data`);
        res.json(result);

    } catch (err) {
        console.error('ERROR in getAllStudents:', err);
        res.status(500).json({ error: 'Server error', message: err.message });
    }
};

exports.updateUser = async (req, res) => {
    const { name, username, email, phoneNumber, qualification, password } = req.body;
    try {
        let user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        if (name) user.name = name;
        if (username) user.username = username;
        if (email) user.email = email;
        if (phoneNumber) user.phoneNumber = phoneNumber;
        if (qualification) user.qualification = qualification;
        
        if (password) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);
        }

        if (req.file) {
            user.avatar = req.file.path;
        }

        await user.save();
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getInstructorApplications = async (req, res) => {
    try {
        const applications = await InstructorApplication.find().sort({ createdAt: -1 });
        res.json(applications);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.approveInstructorApplication = async (req, res) => {
    try {
        const { id } = req.params;
        const application = await InstructorApplication.findById(id);
        
        if (!application) return res.status(404).json({ msg: 'Application not found' });
        
        application.status = 'approved';
        await application.save();

        // Update User Role to Instructor
        const user = await User.findById(application.user);
        if (user) {
            user.role = 'instructor';
            user.qualification = application.qualification;
            user.phoneNumber = application.phoneNumber;
            await user.save();
        }

        res.json({ msg: 'Application approved successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getSalesAnalytics = async (req, res) => {
    try {
        const Course = require('../models/Course');
        const courses = await Course.find({});

        // Bar Chart: Top Selling Courses (Limit to top 10 for readability)
        const courseSales = courses.map(c => ({
            name: c.title,
            sales: c.enrolledStudents ? c.enrolledStudents.length : 0
        })).sort((a, b) => b.sales - a.sales).slice(0, 10);

        // Pie Chart: Category Distribution
        const categoryMap = new Map();
        courses.forEach(c => {
            const cat = c.category || 'Uncategorized';
            const count = c.enrolledStudents ? c.enrolledStudents.length : 0;
            categoryMap.set(cat, (categoryMap.get(cat) || 0) + count);
        });

        const categorySales = Array.from(categoryMap).map(([name, value]) => ({ name, value }));

        res.json({ courseSales, categorySales });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};

exports.toggleFeaturedCourse = async (req, res) => {
    try {
        const Course = require('../models/Course');
        const course = await Course.findById(req.params.id);
        
        if (!course) return res.status(404).json({ msg: 'Course not found' });

        course.isFeatured = !course.isFeatured;
        await course.save();

        res.json(course);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};

exports.deleteCourse = async (req, res) => {
    try {
        const Course = require('../models/Course');
        const course = await Course.findByIdAndDelete(req.params.id);
        
        if (!course) return res.status(404).json({ msg: 'Course not found' });

        res.json({ msg: 'Course deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};
