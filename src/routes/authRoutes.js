const express = require('express');
const router = express.Router();
const { register } = require('../controllers/authController');
const { registerValidationRules, validate } = require('../validators/authValidator');

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', registerValidationRules, validate, register);

module.exports = router;
