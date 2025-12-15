const Course = require('../models/Course');
const User = require('../models/User'); // Assuming User model exists

exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('instructor', 'name')
      .select('-videos.videoUrl -videos.publicId'); // Hide video links for list view
    res.json(courses);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate('instructor', 'name email avatar qualification');
    if (!course) {
        return res.status(404).json({ msg: 'Course not found' });
    }

    // Check if user is enrolled or is the instructor
    // Robust check: compare ObjectIds as strings
    let isEnrolled = false;
    let isInstructor = false;

    if (req.user) {
        isEnrolled = course.enrolledStudents.some(id => id.toString() === req.user.id);
        isInstructor = course.instructor._id.toString() === req.user.id;
    }
    
    if (isEnrolled || isInstructor) {
        res.json(course);
    } else {
         // Return course without video URLs if not enrolled
         // We still return enrolledStudents so frontend knows user is NOT enrolled (or simply to show count)
         const courseObj = course.toObject();
         if (courseObj.videos) {
             courseObj.videos = courseObj.videos.map(v => {
                 if (v.isFree) return v;
                 const { videoUrl, publicId, ...rest } = v;
                 return rest;
             });
         }
         res.json(courseObj);
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.createCourse = async (req, res) => {
    // Only instructor can create
    if (req.user.role !== 'instructor') { // Assuming role is in req.user set by auth middleware
        return res.status(403).json({ msg: 'Authorization denied. Only instructors can create courses.' });
    }

    const { title, description, price, category } = req.body;
    // Thumbnail handled by multer in routes, adds file to req.file
    let thumbnail = '';
    if (req.file) {
        thumbnail = req.file.path;
    }

    try {
        const newCourse = new Course({
            title,
            description,
            price,
            category,
            thumbnail,
            instructor: req.user.id
        });
        const course = await newCourse.save();
        res.json(course);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.updateCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) return res.status(404).json({ msg: 'Course not found' });

        if (course.instructor.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized' });
        }

        const { title, description, price, category } = req.body;
        
        if (title) course.title = title;
        if (description) course.description = description;
        if (price) course.price = price;
        if (category) course.category = category;
        if (req.file) {
            course.thumbnail = req.file.path;
        }

        await course.save();
        res.json(course);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.addVideoToCourse = async (req, res) => {
     try {
        const course = await Course.findById(req.params.id);
        if (!course) return res.status(404).json({ msg: 'Course not found' });

        // Check ownership
        if (course.instructor.toString() !== req.user.id) {
            return res.status(403).json({ msg: 'User not authorized' });
        }

        const { title, type, videoUrl, isFree } = req.body;
        // If upload, req.file.path will be the url
        
        let finalVideoUrl = videoUrl;
        let publicId = '';

        if (type === 'upload' && req.file) {
            finalVideoUrl = req.file.path;
            publicId = req.file.filename;
        }

        const newVideo = {
            title,
            type: type || 'upload',
            videoUrl: finalVideoUrl,
            publicId,
            isFree: isFree === 'true' // FormData sends strings
        };

        course.videos.push(newVideo);
        await course.save();
        res.json(course);

     } catch (err) {
         console.error(err.message);
         res.status(500).send('Server error');
     }
}

exports.updateVideoInCourse = async (req, res) => {
    try {
        const { courseId, videoId } = req.params;
        const { title, isFree } = req.body;
        
        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ msg: 'Course not found' });
        
        if (course.instructor.toString() !== req.user.id) {
             return res.status(403).json({ msg: 'Not authorized' });
        }

        const video = course.videos.id(videoId);
        if (!video) return res.status(404).json({ msg: 'Video not found' });

        if (title) video.title = title;
        if (isFree !== undefined) video.isFree = isFree;

        await course.save();
        res.json(course);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.deleteVideoFromCourse = async (req, res) => {
     try {
        const { courseId, videoId } = req.params;
        
        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ msg: 'Course not found' });

        if (course.instructor.toString() !== req.user.id) {
             return res.status(403).json({ msg: 'Not authorized' });
        }
        
        // Mongoose pull
        course.videos.pull({ _id: videoId });
        await course.save();
        res.json(course);
     } catch (err) {
         console.error(err);
         res.status(500).send('Server error');
     }
};

exports.getInstructorAnalytics = async (req, res) => {
    try {
        const courses = await Course.find({ instructor: req.user.id });
        const totalCourses = courses.length;
        const totalEnrollments = courses.reduce((acc, course) => acc + course.enrolledStudents.length, 0);
        const totalEarnings = courses.reduce((acc, course) => acc + (course.price * course.enrolledStudents.length), 0);

        res.json({
            totalCourses,
            totalEnrollments,
            totalEarnings,
            courses // Return detailed list for charts if needed
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getInstructorStudents = async (req, res) => {
    try {
        const courses = await Course.find({ instructor: req.user.id })
            .populate('enrolledStudents', 'name email avatar');

        const studentsMap = new Map();

        courses.forEach(course => {
            if (course.enrolledStudents && Array.isArray(course.enrolledStudents)) {
                course.enrolledStudents.forEach(student => {
                    // Check if student exists (might be null if user deleted)
                    if (student) {
                        const studentId = student._id.toString();
                        if (!studentsMap.has(studentId)) {
                            studentsMap.set(studentId, {
                                _id: studentId,
                                name: student.name,
                                email: student.email,
                                avatar: student.avatar,
                                enrolledCourses: []
                            });
                        }
                        studentsMap.get(studentId).enrolledCourses.push({
                            courseId: course._id,
                            courseTitle: course.title
                        });
                    }
                });
            }
        });

        const students = Array.from(studentsMap.values());
        res.json(students);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getInstructorSalesAnalytics = async (req, res) => {
    try {
        const courses = await Course.find({ instructor: req.user.id });
        
        // Data for Bar Graph: Course Name vs Enrollments
        const salesData = courses.map(course => ({
            name: course.title,
            sales: course.enrolledStudents.length
        }));

        // Data for Pie Chart: Course Distribution
        // Just return the same data, frontend can use it for Pie Chart
        res.json({ salesData });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};
