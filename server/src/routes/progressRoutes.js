const express = require('express');
const progressController = require('../controllers/progressController');

const router = express.Router();

// @route   POST /api/progress/save
// @desc    Save user progress
// @access  Public
router.post('/save', progressController.saveProgress);

// @route   GET /api/progress/:userId/:courseId
// @desc    Get user progress
// @access  Public
router.get('/:userId/:courseId', progressController.getProgress);

module.exports = router;
