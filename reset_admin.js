const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User'); // Adjust path as needed

dotenv.config();

const resetAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');

    const adminEmail = process.env.ADMIN_USERNAME || 'admin@edify.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    
    console.log(`Resetting Admin to: ${adminEmail} / ${adminPassword}`);

    // Find any existing admin
    let admin = await User.findOne({ role: 'admin' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    if (admin) {
        console.log('Found existing admin. Updating credentials...');
        admin.username = adminEmail;
        admin.email = adminEmail; // Set email too just in case
        admin.password = hashedPassword;
        admin.name = 'Admin'; // Ensure name is set
        await admin.save();
        console.log('Admin credentials updated successfully.');
    } else {
        console.log('No admin found. Creating new admin...');
        await User.create({
            name: 'Admin',
            username: adminEmail,
            email: adminEmail,
            password: hashedPassword,
            role: 'admin'
        });
        console.log('New Admin created successfully.');
    }
    
    console.log('Done.');
    process.exit();

  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
};

resetAdmin();
