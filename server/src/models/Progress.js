const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const progressSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  completedExercises: [{ type: String }],
  currentExerciseId: { type: String },
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Progress', progressSchema);
