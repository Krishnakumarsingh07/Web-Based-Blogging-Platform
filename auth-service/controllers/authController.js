const User = require('../models/User');
const Otp = require('../models/Otp');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const axios = require('axios');

const generateToken = (id, role, username, email) => {
  return jwt.sign(
    { id: id.toString(), role, username, email }, 
    process.env.JWT_SECRET || 'supersecretkey', 
    { expiresIn: '30d' }
  );
};

// Config Nodemailer
const getTransporter = async () => {
  if (process.env.GMAIL_USER && process.env.GMAIL_PASS) {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS,
      },
    });
  }

  // Fallback: use ethereal for dev testing if no real gmail is configured
  let testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
};

const sendOtpEmail = async (email, otpCode, context = 'verify your account') => {
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: '"Bloggs App" <noreply@bloggs.local>',
      to: email,
      subject: `Your OTP to ${context}`,
      text: `Your OTP is ${otpCode}. It will expire in 5 minutes.`,
    });
    console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
    return true;
  } catch(e) {
    console.error("Email send failed", e);
    return false;
  }
};

const sendSignupOtp = async (req, res) => {
  try {
    const { email, username } = req.body;
    if (!email || !username) return res.status(400).json({ message: 'Email and username are required' });
    
    // Check unique email and username
    const existingEmail = await User.findOne({ email });
    const existingUsername = await User.findOne({ username });
    if (existingEmail) return res.status(400).json({ message: 'Email already registered' });
    if (existingUsername) return res.status(400).json({ message: 'Username is taken' });

    // Generate 6 digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store in DB
    await Otp.deleteMany({ email }); // Clear previous OTPs
    await Otp.create({ email, otp: otpCode });

    // Send email
    const emailSent = await sendOtpEmail(email, otpCode, 'sign up');
    if (!emailSent) {
      return res.status(500).json({ message: 'Failed to send OTP to email due to a server error.' });
    }

    res.json({ message: 'OTP sent successfully to email' });
  } catch(error) {
    res.status(500).json({ message: error.message });
  }
};

const registerUser = async (req, res) => {
  try {
    const { username, email, password, role, otp } = req.body;
    if (!otp) return res.status(400).json({ message: 'OTP is required' });

    const validOtp = await Otp.findOne({ email, otp });
    if (!validOtp) return res.status(400).json({ message: 'Invalid or expired OTP' });

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ username, email, password, role });
    
    // Clear OTP
    await Otp.deleteOne({ _id: validOtp._id });

    if (user) {
      // Create profile in user service
      try {
        await axios.post('http://localhost:3002/create-profile', 
          {
            username: user.username,
            email: user.email,
            role: user.role
          },
          {
            headers: { Authorization: `Bearer ${generateToken(user._id, user.role, user.username, user.email)}` }
          }
        );
      } catch (error) {
        console.error('Failed to create profile in user service:', error.message);
        // Don't fail the registration if profile creation fails - it can be created later
      }

      res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role, user.username, user.email),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role, user.username, user.email),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- Forgot Password Flow ---
const sendResetOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'Email not found' });

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.deleteMany({ email });
    await Otp.create({ email, otp: otpCode });

    await sendOtpEmail(email, otpCode, 'reset your password');
    res.json({ message: 'OTP sent for password reset' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const validOtp = await Otp.findOne({ email, otp });
    if (!validOtp) return res.status(400).json({ message: 'Invalid or expired OTP' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.password = newPassword;
    await user.save();
    
    await Otp.deleteOne({ _id: validOtp._id });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['Reader', 'Author'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }
    
    // req.user is set by verifyToken middleware (protected route)
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = role;
    await user.save();

    const token = generateToken(user._id, user.role, user.username, user.email);
    
    res.json({
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      token
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { 
  registerUser, 
  loginUser, 
  sendSignupOtp, 
  sendResetOtp, 
  resetPassword,
  updateRole
};
