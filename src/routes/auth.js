const express = require('express');
const {
  register,
  login,
  logout,
  getProfile,
  forgotPassword,
  resetPassword,
  updatePassword,
  verifyEmail
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate, validateRegister, validateLogin } = require('../utils/validation');

const router = express.Router();

// Rutas públicas
router.post('/register', validate(validateRegister), register);
router.post('/login', validate(validateLogin), login);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:resetToken', resetPassword);
router.get('/verify-email/:token', verifyEmail);

// Rutas protegidas
router.get('/profile', protect, getProfile);
router.post('/logout', protect, logout);
router.put('/update-password', protect, updatePassword);

module.exports = router;