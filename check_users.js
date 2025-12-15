const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const checkUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');
    
    const users = await User.find({});
    console.log(`Found ${users.length} users:`);
    users.forEach(u => {
      console.log(`ID: ${u._id}, Name: ${u.name}, Username: ${u.username}, Email: ${u.email}, Role: ${u.role}, Password Exists: ${!!u.password}`);
      if (!u.password) {
          console.log('WARNING: User has no password!');
      }
    });
    
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

checkUsers();
