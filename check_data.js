const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');
require('dotenv').config();

const checkStudents = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Attributes: Connected to DB');

        const courses = await Course.find();
        console.log(`Found ${courses.length} courses.`);

        let allEnrolledIds = [];
        courses.forEach(c => {
            if (c.enrolledStudents && c.enrolledStudents.length > 0) {
                console.log(`Course "${c.title}" has ${c.enrolledStudents.length} enrolled students.`);
                allEnrolledIds = [...allEnrolledIds, ...c.enrolledStudents];
            }
        });

        console.log('Total Enrolled IDs found:', allEnrolledIds.length);

        const students = await User.find({ _id: { $in: allEnrolledIds } });
        console.log('Users found matching these IDs:', students.length);
        
        students.forEach(s => {
            console.log(` - Found Student: ${s.name} (${s.email}) [Role: ${s.role}]`);
        });

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

checkStudents();
