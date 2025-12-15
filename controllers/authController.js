const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const InstructorApplication = require('../models/InstructorApplication');

exports.signup = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    user = new User({ name, email, password, role: 'user' });
    
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    const payload = { user: { id: user.id, role: user.role } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5d' }, (err, token) => {
      if (err) throw err;
      res.json({ 
          token, 
          user: { 
              _id: user.id,
              id: user.id,
              name: user.name, 
              username: user.username, 
              email: user.email, 
              role: user.role,
              phoneNumber: user.phoneNumber,
              qualification: user.qualification,
              avatar: user.avatar
          } 
      });
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

exports.login = async (req, res) => {
  const { identifier, password } = req.body; // identifier can be email or username
  try {
    // Check for email OR username
    let user = await User.findOne({ 
        $or: [{ email: identifier }, { username: identifier }] 
    });

    if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

    const payload = { user: { id: user.id, role: user.role } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '5d' }, (err, token) => {
      if (err) throw err;
      res.json({ 
          token, 
          user: { 
              _id: user.id,
              id: user.id,
              name: user.name, 
              username: user.username, 
              email: user.email, 
              role: user.role,
              phoneNumber: user.phoneNumber,
              qualification: user.qualification,
              avatar: user.avatar
          } 
      });
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.applyForInstructor = async (req, res) => {
    try {
        const { name, email, phoneNumber, qualification, experience } = req.body;
        
        // Check if already applied
        const existingApp = await InstructorApplication.findOne({ user: req.user.id });
        if (existingApp) {
            return res.status(400).json({ msg: 'Application already submitted' });
        }

        const newApplication = new InstructorApplication({
            user: req.user.id,
            name,
            email,
            phoneNumber,
            qualification,
            experience
        });

        await newApplication.save();
        res.json({ msg: 'Application submitted successfully', application: newApplication });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getApplicationStatus = async (req, res) => {
    try {
        const application = await InstructorApplication.findOne({ user: req.user.id });
        if (!application) return res.json({ hasApplied: false });
        res.json({ hasApplied: true, status: application.status });
    } catch (err) {
         console.error(err.message);
         res.status(500).send('Server error');
    }
};
