const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const {
  registerValidationRules,
  loginValidationRules,
  validate
} = require('../validators/authValidator');
const { protect } = require('../middlewares/authMiddleware');

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', registerValidationRules, validate, register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user and get JWT token
 * @access  Public
 */
router.post('/login', loginValidationRules, validate, login);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get currently logged in user profile
 * @access  Private
 */
router.get('/me', protect, getMe);

module.exports = router;
