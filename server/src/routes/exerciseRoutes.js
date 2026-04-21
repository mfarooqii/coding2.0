const express = require('express');
const exerciseController = require('../controllers/exerciseController');

const router = express.Router();

// @route   GET /api/exercises/:courseId
// @desc    Get all exercises for a course
// @access  Public
router.get('/:courseId', exerciseController.getExercises);

// @route   GET /api/exercises/:courseId/:exerciseId
// @desc    Get a single exercise
// @access  Public
router.get('/:courseId/:exerciseId', exerciseController.getExercise);

// @route   POST /api/exercises/:courseId/:exerciseId/validate
// @desc    Validate code submission
// @access  Public
router.post('/:courseId/:exerciseId/validate', exerciseController.validateCode);

module.exports = router;
