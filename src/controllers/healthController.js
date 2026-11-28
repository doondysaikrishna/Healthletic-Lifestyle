const { HealthProfile } = require('../models/HealthProfile');

/**
 * @desc    Get currently authenticated user's health profile
 * @route   GET /api/v1/health
 * @access  Private
 */
const getHealthProfile = async (req, res, next) => {
  try {
    const healthProfile = await HealthProfile.findOne({ user: req.user._id }).populate(
      'user',
      'fullName email phoneNumber'
    );

    if (!healthProfile) {
      return res.status(404).json({
        success: false,
        message: 'Health profile not found for this user'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        healthProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create or upsert health profile for authenticated user
 * @route   POST /api/v1/health  or  PUT /api/v1/health
 * @access  Private
 */
const saveHealthProfile = async (req, res, next) => {
  try {
    const { age, height, weight, fitnessGoal, activityLevel } = req.body;

    const existing = await HealthProfile.findOne({ user: req.user._id });
    const isNew = !existing;

    const healthProfile = await HealthProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        user: req.user._id,
        age,
        height,
        weight,
        fitnessGoal,
        activityLevel
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(isNew ? 201 : 200).json({
      success: true,
      message: isNew
        ? 'Health profile created successfully'
        : 'Health profile updated successfully',
      data: {
        healthProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update specific fields in health profile
 * @route   PATCH /api/v1/health
 * @access  Private
 */
const updateHealthProfile = async (req, res, next) => {
  try {
    const allowedUpdates = ['age', 'height', 'weight', 'fitnessGoal', 'activityLevel'];
    const updates = {};

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update'
      });
    }

    const healthProfile = await HealthProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!healthProfile) {
      return res.status(404).json({
        success: false,
        message: 'Health profile not found for this user'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Health profile updated successfully',
      data: {
        healthProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete health profile
 * @route   DELETE /api/v1/health
 * @access  Private
 */
const deleteHealthProfile = async (req, res, next) => {
  try {
    const deleted = await HealthProfile.findOneAndDelete({ user: req.user._id });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Health profile not found for this user'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Health profile deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHealthProfile,
  saveHealthProfile,
  updateHealthProfile,
  deleteHealthProfile
};
