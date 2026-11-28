const User = require('../models/User');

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

module.exports = {
  register
};
