const Progress = require('../models/Progress');

// @desc    Save user progress
// @route   POST /api/progress/save
// @access  Public
exports.saveProgress = async (req, res) => {
  try {
    const { userId, courseId, exerciseId, completed } = req.body;

    if (!userId || !courseId) {
      return res.status(400).json({ error: 'userId and courseId are required.' });
    }

    // Find or create progress record
    let progress = await Progress.findOne({ userId, courseId });

    if (completed) {
      if (!progress) {
        // Create new progress record
        progress = new Progress({
          userId,
          courseId,
          completedExercises: [exerciseId],
          currentExerciseId: null
        });
      } else {
        // Add to completed exercises
        if (!progress.completedExercises.includes(exerciseId)) {
          progress.completedExercises.push(exerciseId);
        }
      }
    } else {
      if (!progress) {
        // Create new progress record
        progress = new Progress({
          userId,
          courseId,
          completedExercises: [],
          currentExerciseId: exerciseId
        });
      } else {
        // Set current exercise
        progress.currentExerciseId = exerciseId;
      }
    }

    await progress.save();

    res.json({ success: true, progress });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get user progress
// @route   GET /api/progress/:userId/:courseId
// @access  Public
exports.getProgress = async (req, res) => {
  try {
    const progress = await Progress.findOne({
      userId: req.params.userId,
      courseId: req.params.courseId
    });

    if (!progress) {
      return res.json({
        completedExercises: [],
        currentExerciseId: null
      });
    }

    res.json(progress);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
