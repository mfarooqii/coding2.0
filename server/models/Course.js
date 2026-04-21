const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  // Array of all exercises belonging to this course
  exercises: [{
    type: mongoose.Schema.Types.ObjectId, // Reference to Exercise model
    ref: 'Exercise'
  }],
  // Optional: ordering information or related modules
  modules: [{
    name: String,
    order: Number
  }]
}, { timestamps: true });

module.exports = mongoose.model('Course', CourseSchema);