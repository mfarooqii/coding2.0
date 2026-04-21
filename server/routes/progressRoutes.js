const express = require('express');
const router = express.Router();
const { getDb } = require('../mockDb');

// POST /api/progress/save
router.post('/save', async (req, res) => {
  const { courseId, exerciseId, completed } = req.body;
  const userId = req.user.id;

  if (!courseId || !exerciseId)
    return res.status(400).json({ message: 'courseId and exerciseId are required.' });

  try {
    const db = getDb();
    await db.saveProgress({ userId, courseId, exerciseId, completed });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to save progress.' });
  }
});

// GET /api/progress?courseId=expressjs
router.get('/', (req, res) => {
  const userId = req.user.id;
  const { courseId } = req.query;
  const db = getDb();
  const progress = db.getProgress(userId, courseId);
  res.json({ progress });
});

module.exports = router;