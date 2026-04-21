const Exercise = require('../models/Exercise');

// @desc    Get all exercises for a course
// @route   GET /api/exercises/:courseId
// @access  Public
exports.getExercises = async (req, res) => {
  try {
    const exercises = await Exercise.find({ courseId: req.params.courseId })
      .sort({ order: 1 });

    res.json(exercises);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get a single exercise by ID
// @route   GET /api/exercises/:courseId/:exerciseId
// @access  Public
exports.getExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findOne({
      courseId: req.params.courseId,
      exerciseId: req.params.exerciseId
    });

    if (!exercise) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    res.json(exercise);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Validate code submission
// @route   POST /api/exercises/:courseId/:exerciseId/validate
// @access  Public
exports.validateCode = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'No code provided.' });
    }

    // Get the exercise to find expected return
    const exercise = await Exercise.findOne({
      courseId: req.params.courseId,
      exerciseId: req.params.exerciseId
    });

    if (!exercise) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    // Pass code to execution controller for validation
    const executionController = require('../controllers/executionController');
    const result = await executionController({ code, expectedReturn: exercise.expectedReturn });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
