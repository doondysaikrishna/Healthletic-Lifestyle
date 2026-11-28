const express = require('express');
const router = express.Router();
const {
  getHealthProfile,
  saveHealthProfile,
  updateHealthProfile,
  deleteHealthProfile
} = require('../controllers/healthController');
const {
  healthProfileValidationRules,
  healthProfileUpdateRules,
  validateHealth
} = require('../validators/healthValidator');
const { protect } = require('../middlewares/authMiddleware');

// All health endpoints require authentication
router.use(protect);

/**
 * @route   GET /api/v1/health
 * @desc    Get user's health profile
 * @access  Private
 */
router.get('/', getHealthProfile);

/**
 * @route   POST /api/v1/health
 * @desc    Create or upsert health profile
 * @access  Private
 */
router.post('/', healthProfileValidationRules, validateHealth, saveHealthProfile);

/**
 * @route   PUT /api/v1/health
 * @desc    Full update or upsert health profile
 * @access  Private
 */
router.put('/', healthProfileValidationRules, validateHealth, saveHealthProfile);

/**
 * @route   PATCH /api/v1/health
 * @desc    Partial update health profile
 * @access  Private
 */
router.patch('/', healthProfileUpdateRules, validateHealth, updateHealthProfile);

/**
 * @route   DELETE /api/v1/health
 * @desc    Delete health profile
 * @access  Private
 */
router.delete('/', deleteHealthProfile);

module.exports = router;
