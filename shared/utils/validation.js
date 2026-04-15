const mongoose = require('mongoose');

// Email validation
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
};

// Username validation (alphanumeric, 3-30 chars)
const isValidUsername = (username) => {
  const usernameRegex = /^[a-zA-Z0-9_-]{3,30}$/;
  return usernameRegex.test(username);
};

// Password validation (min 8 chars, at least one uppercase, one lowercase, one number)
const isValidPassword = (password) => {
  if (password.length < 8) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[a-z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
};

// String length validation
const isValidStringLength = (str, minLength = 1, maxLength = 10000) => {
  if (typeof str !== 'string') return false;
  const trimmed = str.trim();
  return trimmed.length >= minLength && trimmed.length <= maxLength;
};

// MongoDB ObjectId validation
const isValidObjectId = (id) => {
  if (typeof id !== 'string') return false;
  return mongoose.Types.ObjectId.isValid(id);
};

// URL validation - accepts absolute URLs, relative paths, and data URIs
const isValidUrl = (url) => {
  if (typeof url !== 'string' || url.length === 0) return false;
  
  // Allow data URIs (e.g., data:image/png;base64,...)
  if (url.startsWith('data:')) {
    return url.includes(',') && (url.includes('image/') || url.includes('jpeg') || url.includes('png') || url.includes('gif') || url.includes('webp'));
  }
  
  // Allow relative paths (e.g., /uploads/image.png, assets/image.png)
  if (url.startsWith('/') || url.startsWith('./') || url.startsWith('../')) {
    return url.length > 0 && url.length <= 2048; // Max 2KB for URL length
  }
  
  // Allow absolute URLs (with http/https/ftp protocols)
  try {
    const urlObj = new URL(url);
    return ['http:', 'https:', 'ftp:'].includes(urlObj.protocol) && url.length <= 2048;
  } catch {
    return false;
  }
};

// Tag validation (array of strings)
const isValidTags = (tags) => {
  if (!Array.isArray(tags)) return false;
  if (tags.length > 10) return false; // Max 10 tags
  return tags.every(tag => 
    typeof tag === 'string' && 
    tag.length >= 2 && 
    tag.length <= 50 &&
    /^[a-zA-Z0-9\s-]+$/.test(tag) // Alphanumeric, spaces, hyphens only
  );
};

// Status validation
const isValidStatus = (status, validStatuses = ['draft', 'published']) => {
  return validStatuses.includes(status);
};

// Role validation
const isValidRole = (role) => {
  return ['Reader', 'Author'].includes(role);
};

// OTP validation (6 digits)
const isValidOTP = (otp) => {
  return /^\d{6}$/.test(otp);
};

// Trim and validate string (removes whitespace)
const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim();
};

// Sanitize and validate email
const sanitizeEmail = (email) => {
  if (typeof email !== 'string') return '';
  return email.toLowerCase().trim();
};

module.exports = {
  isValidEmail,
  isValidUsername,
  isValidPassword,
  isValidStringLength,
  isValidObjectId,
  isValidUrl,
  isValidTags,
  isValidStatus,
  isValidRole,
  isValidOTP,
  sanitizeString,
  sanitizeEmail
};
