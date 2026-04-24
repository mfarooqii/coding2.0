const Exercise = require('./server/models/Exercise');
const seed = require('./server/seedData');

async function checkExercises() {
  try {
    await seed();
    const exercises = await Exercise.find().sort({ order: 1 });
    
    console.log('=== Express Course Exercises ===');
    console.log('Total exercises:', exercises.length);
    console.log('');
    exercises.forEach((e, i) => {
      console.log(`${i + 1}. Ex${e.order}: ${e.title}`);
    });
    
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

checkExercises();
