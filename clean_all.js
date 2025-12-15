require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');

const cleanAll = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');
    
    await User.deleteMany({});
    console.log('All users removed');

    await Course.deleteMany({});
    console.log('All courses removed');
    
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

cleanAll();
