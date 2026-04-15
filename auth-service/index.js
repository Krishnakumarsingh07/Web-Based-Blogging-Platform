require('dotenv').config({ path: __dirname + '/.env' });

const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { registerUser, loginUser, sendSignupOtp, sendResetOtp, resetPassword, updateRole } = require('./controllers/authController');
const { verifyToken } = require('../shared/middleware/auth');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

app.post('/register', registerUser);
app.post('/login', loginUser);
app.post('/send-otp', sendSignupOtp);
app.post('/forgot-password/send-otp', sendResetOtp);
app.post('/forgot-password/reset', resetPassword);
app.post('/update-role', verifyToken, updateRole);

// Initialize database
const setup = async () => {
  try {
    await connectDB('authDB');
  } catch (error) {
    console.error('Fatal: Failed to initialize Auth Service:', error);
    process.exit(1);
  }
};

setup().catch(error => {
  console.error('Fatal: Setup failed:', error);
  process.exit(1);
});

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Auth Service running on port ${PORT}`);
});
