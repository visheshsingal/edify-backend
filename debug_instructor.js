const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const checkLatestInstructor = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');
        
        const instructor = await User.findOne({ role: 'instructor' }).sort({ createdAt: -1 });
        
        if (!instructor) {
            console.log('No instructors found.');
        } else {
            console.log('Latest Instructor:');
            console.log('Name:', instructor.name);
            console.log('Username:', instructor.username);
            console.log('Email:', instructor.email);
            console.log('Phone:', instructor.phoneNumber);
            console.log('Qualification:', instructor.qualification);
            console.log('Avatar:', instructor.avatar);
            console.log('Created At:', instructor.createdAt);
            
            console.log('\nFull Object:', instructor.toObject());
        }
        
    } catch (err) {
        console.error(err);
    } finally {
        mongoose.disconnect();
    }
};

checkLatestInstructor();
