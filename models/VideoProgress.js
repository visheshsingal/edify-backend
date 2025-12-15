const mongoose = require('mongoose');

const videoProgressSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  videoId: { type: String, required: true }, // The _id of the video within course.videos array
  completionPercentage: { type: Number, default: 0, min: 0, max: 100 },
  isCompleted: { type: Boolean, default: false },
  lastWatchedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

// Compound index to ensure one progress record per student per video
videoProgressSchema.index({ student: 1, course: 1, videoId: 1 }, { unique: true });

module.exports = mongoose.model('VideoProgress', videoProgressSchema);
