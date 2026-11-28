const { body, validationResult } = require('express-validator');
const { ACTIVITY_LEVELS } = require('../models/HealthProfile');

const normalizedActivityLevels = ACTIVITY_LEVELS.map((a) => a.toLowerCase());

/**
 * Validation rules for creating or full-replacing a health profile
 */
const healthProfileValidationRules = [
  body('age')
    .notEmpty()
    .withMessage('Age is required')
    .isInt({ min: 1, max: 120 })
    .withMessage('Age must be an integer between 1 and 120'),

  body('height')
    .notEmpty()
    .withMessage('Height is required (in cm)')
    .isFloat({ min: 30, max: 300 })
    .withMessage('Height must be a number between 30 and 300 cm'),

  body('weight')
    .notEmpty()
    .withMessage('Weight is required (in kg)')
    .isFloat({ min: 10, max: 500 })
    .withMessage('Weight must be a number between 10 and 500 kg'),

  body('fitnessGoal')
    .trim()
    .notEmpty()
    .withMessage('Fitness Goal is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Fitness Goal must be between 2 and 100 characters'),

  body('activityLevel')
    .trim()
    .notEmpty()
    .withMessage('Activity Level is required')
    .custom((value) => {
      if (!normalizedActivityLevels.includes(value.toLowerCase())) {
        throw new Error(
          `Invalid Activity Level. Supported values: ${ACTIVITY_LEVELS.join(', ')}`
        );
      }
      return true;
    })
];

/**
 * Validation rules for partial updates to a health profile
 */
const healthProfileUpdateRules = [
  body('age')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Age must be an integer between 1 and 120'),

  body('height')
    .optional()
    .isFloat({ min: 30, max: 300 })
    .withMessage('Height must be a number between 30 and 300 cm'),

  body('weight')
    .optional()
    .isFloat({ min: 10, max: 500 })
    .withMessage('Weight must be a number between 10 and 500 kg'),

  body('fitnessGoal')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Fitness Goal must be between 2 and 100 characters'),

  body('activityLevel')
    .optional()
    .trim()
    .custom((value) => {
      if (!normalizedActivityLevels.includes(value.toLowerCase())) {
        throw new Error(
          `Invalid Activity Level. Supported values: ${ACTIVITY_LEVELS.join(', ')}`
        );
      }
      return true;
    })
];

/**
 * Validation error result middleware
 */
const validateHealth = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors
    });
  }
  next();
};

module.exports = {
  healthProfileValidationRules,
  healthProfileUpdateRules,
  validateHealth
};
