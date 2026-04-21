const express = require('express');
const router = express.Router();
const { getDb } = require('../mockDb');

// GET /api/courses
router.get('/courses', (req, res) => {
  res.json(getDb().getCourses());
});

// GET /api/courses/:courseId/chapters  — full chapter + exercise list for sidebar
router.get('/courses/:courseId/chapters', (req, res) => {
  const chapters = getDb().getChaptersForCourse(req.params.courseId);
  if (!chapters) return res.status(404).json({ error: 'Course not found' });
  res.json(chapters);
});

// GET /api/exercises/:exerciseId — full exercise detail (instructions, hints, tests metadata)
router.get('/exercises/:exerciseId', (req, res) => {
  const ex = getDb().getExercise(req.params.exerciseId);
  if (!ex) return res.status(404).json({ error: 'Exercise not found' });
  // Don't send full test code or solution to client
  const { tests, sandboxSetup, ...safe } = ex;
  res.json(safe);
});

module.exports = router;
