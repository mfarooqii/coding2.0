const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcrypt');

async function seed() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codeacademy');
    console.log('Connected to MongoDB for seeding');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin', 10);
    const adminUser = new User({
      username: 'admin',
      email: 'admin@example.com',
      password: hashedPassword,
      progress: {
        currentCourse: null,
        completedExercises: [],
        currentExercise: null
      }
    });
    await adminUser.save();
    console.log('✅ Admin user created');

    // Create demo user
    const demoUser = new User({
      username: 'demo',
      email: 'demo@example.com',
      password: hashedPassword,
      progress: {
        currentCourse: 'expressjs/basic',
        completedExercises: [],
        currentExercise: null
      }
    });
    await demoUser.save();
    console.log('✅ Demo user created');

    // Clear existing users
    await User.deleteMany({});
    await adminUser.save();
    await demoUser.save();

    console.log('✅ Database seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

// Only run seed if called directly
if (require.main === module) {
  seed();
}

module.exports = seed;
