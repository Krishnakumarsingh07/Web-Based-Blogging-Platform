require('dotenv').config({ path: __dirname + '/.env' });

const express = require('express');
const cors = require('cors');
const connectDB = require('../shared/config/db');
const { registerUser, loginUser, sendSignupOtp, sendResetOtp, resetPassword, updateRole } = require('./controllers/authController');
const { verifyToken } = require('../shared/middleware/auth');

const app = express();
app.use(express.json());
app.use(cors());

connectDB('authDB');

app.post('/register', registerUser);
app.post('/login', loginUser);
app.post('/send-otp', sendSignupOtp);
app.post('/forgot-password/send-otp', sendResetOtp);
app.post('/forgot-password/reset', resetPassword);
app.post('/update-role', verifyToken, updateRole);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Auth Service running on port ${PORT}`);
});
