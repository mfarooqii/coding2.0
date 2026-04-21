const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// --- 1. Course Schema (e.g., JavaScript, Express.js) ---
const CourseSchema = new Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  icon: { type: String, default: '📚' },
  exercises: [{ type: Schema.Types.ObjectId, ref: 'Exercise' }] // Links to exercises
});

module.exports = mongoose.model('Course', CourseSchema);

// --- 2. Progress Schema (Track user progress) ---
const ProgressSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  completedExercises: [{ type: String }],
  currentExerciseId: { type: String },
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Progress', ProgressSchema);