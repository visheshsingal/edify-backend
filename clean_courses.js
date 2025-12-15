require('dotenv').config();
const mongoose = require('mongoose');
const Course = require('./models/Course');

const cleanCourses = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');
    
    await Course.deleteMany({});
    console.log('All courses removed');
    
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

cleanCourses();
