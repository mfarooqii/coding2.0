const express = require('express');
const router = express.Router();
const { getDb } = require('../mockDb');
const { runTests } = require('../utils/testRunner');

// POST /api/execute
router.post('/', async (req, res) => {
  const { exerciseId, code } = req.body || {};
  if (!exerciseId || code === undefined) {
    return res.status(400).json({ error: 'exerciseId and code are required' });
  }

  const exercise = getDb().getExercise(exerciseId);
  if (!exercise) return res.status(404).json({ error: 'Exercise not found: ' + exerciseId });

  try {
    const result = await runTests(exercise, code);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Execution error: ' + e.message });
  }
});

module.exports = router;
