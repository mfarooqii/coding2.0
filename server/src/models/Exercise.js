const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const exerciseSchema = new Schema({
  exerciseId: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'senior'], required: true },
  initialCode: { type: String, required: true },
  expectedReturn: { type: String },
  hints: [{ type: String }],
  order: { type: Number, required: true }
});

module.exports = mongoose.model('Exercise', exerciseSchema);
