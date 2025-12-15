const VideoProgress = require('../models/VideoProgress');
const Course = require('../models/Course');
const Certificate = require('../models/Certificate');

// Track video progress
exports.trackProgress = async (req, res) => {
  try {
    const { courseId, videoId, completionPercentage } = req.body;
    const studentId = req.user.id;

    // Validate completion percentage
    const percentage = Math.min(Math.max(completionPercentage, 0), 100);
    const isCompleted = percentage >= 90;

    // Update or create progress record
    const progress = await VideoProgress.findOneAndUpdate(
      { student: studentId, course: courseId, videoId },
      {
        completionPercentage: percentage,
        isCompleted,
        lastWatchedAt: new Date(),
        ...(isCompleted && { completedAt: new Date() })
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, progress });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error tracking progress' });
  }
};

// Get student progress for a specific course
exports.getStudentProgress = async (req, res) => {
  try {
    const { courseId, studentId } = req.params;
    
    const progress = await VideoProgress.find({ 
      student: studentId, 
      course: courseId 
    }).sort({ lastWatchedAt: -1 });

    res.json(progress);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error fetching progress' });
  }
};

// Get all students' progress for instructor's courses
exports.getInstructorStudentsProgress = async (req, res) => {
  try {
    const instructorId = req.user.id;

    // Get all courses by this instructor
    const courses = await Course.find({ instructor: instructorId })
      .populate('enrolledStudents', 'name email avatar');

    // For each course, get progress for all enrolled students
    const progressData = [];

    for (const course of courses) {
      for (const student of course.enrolledStudents) {
        const videoProgress = await VideoProgress.find({
          student: student._id,
          course: course._id
        });

        const totalVideos = course.videos.length;
        const completedVideos = videoProgress.filter(p => p.isCompleted).length;
        const overallProgress = totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;

        // Get last activity
        const lastActivity = videoProgress.length > 0 
          ? videoProgress.reduce((latest, p) => 
              p.lastWatchedAt > latest ? p.lastWatchedAt : latest, 
              videoProgress[0].lastWatchedAt
            )
          : null;

        const certificate = await Certificate.findOne({ student: student._id, course: course._id });

        progressData.push({
          student: {
            _id: student._id,
            name: student.name,
            email: student.email,
            avatar: student.avatar
          },
          course: {
            _id: course._id,
            title: course.title,
            totalVideos
          },
          overallProgress,
          completedVideos,
          lastActivity,
          videoProgress, // Detailed video-wise progress
          certificate: certificate ? { _id: certificate._id, url: certificate.certificateUrl } : null
        });
      }
    }

    // Sort by last activity (most recent first)
    progressData.sort((a, b) => {
      if (!a.lastActivity) return 1;
      if (!b.lastActivity) return -1;
      return new Date(b.lastActivity) - new Date(a.lastActivity);
    });

    res.json(progressData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error fetching instructor progress data' });
  }
};
