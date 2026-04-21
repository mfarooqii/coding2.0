const mongoose = require('mongoose');

const ExerciseSchema = new mongoose.Schema({
  courseId: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  initialCode: {
    type: String,
    required: true
  },
  expectedOutput: {
    type: String,
    required: true
  },
  hints: [{
    text: String,
    order: Number
  }],
  order: {
    type: Number,
    required: true
  }
});

module.exports = mongoose.model('Exercise', ExerciseSchema);
