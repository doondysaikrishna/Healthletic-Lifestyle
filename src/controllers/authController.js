const User = require('../models/User');
const { signToken } = require('../utils/token');

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { fullName, email, password, phoneNumber } = req.body;

    // 1. Check if user with given email already exists (prevent duplicate registrations)
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Registration failed: An account with this email address already exists.'
      });
    }

    // 2. Create new user instance (password will be securely hashed by Mongoose pre-save hook)
    const user = new User({
      fullName,
      email,
      password,
      phoneNumber
    });

    // 3. Save user to MongoDB
    await user.save();

    // 4. Return success response with user details (password excluded by toJSON transform)
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user
      }
    });
  } catch (error) {
    // Handle race-condition MongoDB duplicate key error (code 11000)
    if (error.code === 11000 && error.keyPattern && error.keyPattern.email) {
      return res.status(409).json({
        success: false,
        message: 'Registration failed: An account with this email address already exists.'
      });
    }

    // Pass other unexpected errors to the global error handler
    next(error);
  }
};

/**
 * @desc    Authenticate user and return JWT token
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Find user by email (case-insensitive)
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 2. Verify password against securely hashed password in database
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 3. Generate secure authentication token (JWT)
    const token = signToken({
      id: user._id,
      email: user.email
    });

    // 4. Return appropriate success response with user and token
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently authenticated user profile
 * @route   GET /api/v1/auth/me
 * @access  Private (Requires Bearer token)
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user
    }
  });
};

module.exports = {
  register,
  login,
  getMe
};
