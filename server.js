const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

dotenv.config();

const app = express();

// CORS setup (must be before routes)
app.use(
  cors({
    origin: true,               // echo request origin
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-auth-token', 'Authorization'],
    optionsSuccessStatus: 200,
  })
);


app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/courses', require('./routes/courseRoutes'));
app.use('/api/payment', require('./routes/paymentRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/certificates', require('./routes/certificateRoutes'));

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI).then(async () => {
  console.log('MongoDB connected');
  
  try {
    const userCount = await User.countDocuments();
    console.log(`Current User Count in DB: ${userCount}`);

    // Seed Admin
    const adminExists = await User.findOne({ role: 'admin' });
    console.log('Admin Exists:', !!adminExists);
    
    if (!adminExists) {
      if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
           console.log('Skipping Admin Seed: Missing Env Query (ADMIN_USERNAME/PASSWORD)');
      } else {
          console.log('Seeding Admin...');
          const salt = await bcrypt.genSalt(10);
          const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);
          await User.create({
            name: 'Admin',
            username: process.env.ADMIN_USERNAME,
            password: hashedPassword,
            role: 'admin'
          });
          console.log('Admin seeded successfully');
      }
    }

    // Seed Instructor
    const instructorExists = await User.findOne({ role: 'instructor' });
    console.log('Instructor Exists:', !!instructorExists);

    if (!instructorExists) {
      console.log('Seeding Instructor...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('instructor123', salt);
      await User.create({
        name: 'Instructor',
        username: 'instructor',
        email: 'instructor@example.com',
        password: hashedPassword,
        role: 'instructor'
      });
      console.log('Instructor seeded successfully');
    }
  } catch (seedErr) {
      console.error('Seeding Error Details:', seedErr);
  }

  app.listen(PORT, () => console.log(`Server running on port ${PORT}...`));
}).catch(err => console.error('MongoDB Connection Error:', err));
