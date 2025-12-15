require('dotenv').config();
const mongoose = require('mongoose');

const fixDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');
    
    try {
        await mongoose.connection.collection('users').drop();
        console.log('Users collection dropped (including indexes)');
    } catch (e) {
        if (e.code === 26) {
            console.log('Users collection does not exist');
        } else {
            console.error('Error dropping users:', e);
        }
    }
    
    // Also drop courses for good measure to have a clean slate
    try {
        await mongoose.connection.collection('courses').drop();
        console.log('Courses collection dropped');
    } catch (e) {
        if (e.code === 26) {
             console.log('Courses collection does not exist');
        } else {
             console.error('Error dropping courses:', e);
        }
    }

    console.log('Database cleaned. Indexes will be rebuilt on next server start.');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

fixDb();
