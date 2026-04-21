const mongoose = require('mongoose');
const User = require('../models/User');
const Course = require('../models/Course');
const Exercise = require('../models/Exercise');
const bcrypt = require('bcrypt');

async function seedData() {
  try {
    await Course.deleteMany({});
    await Exercise.deleteMany({});
    await User.deleteMany({});
    console.log('🧹 Database cleared successfully.');

    // 1. Create Course
    const course = await Course.create({
      title: 'Express.js Fundamentals',
      description: 'A comprehensive course covering basic Express setup and API design.',
      exercises: []
    });
    console.log('✅ Course created successfully.');

    // 2. Create Exercises
    const exercise1 = await Exercise.create({
      courseId: course._id,
      title: 'Hello World Server',
      description: 'Create a simple Express server that listens on port 5000 and returns "Hello World".',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Remember to initialize the Express app and define a GET route for the root path.', order: 1 }],
      order: 1
    });

    const exercise2 = await Exercise.create({
      courseId: course._id,
      title: 'Basic API Route',
      description: 'Enhance the server to return a JSON object detailing the application version.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  try {
    res.json({ version: '1.0.0' });
  } catch (e) {
    res.status(500).json({ error: 'Could not respond' });
  }
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: '{"version": "1.0.0"}\\n',
      hints: [{ text: 'You need to add another GET route handler specifically for /api/version.', order: 1 }],
      order: 2
    });

    const exercise3 = await Exercise.create({
      courseId: course._id,
      title: 'Handle Multiple Routes',
      description: 'Create routes for /about and /contact that return appropriate messages.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Add GET routes for /about and /contact paths.', order: 1 }],
      order: 3
    });

    const exercise4 = await Exercise.create({
      courseId: course._id,
      title: 'Query Parameters',
      description: 'Create a route that accepts a query parameter and returns it in JSON.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Use req.query to access query parameters.', order: 1 }],
      order: 4
    });

    const exercise5 = await Exercise.create({
      courseId: course._id,
      title: 'Custom Response Status',
      description: 'Create a route that returns a 404 status with a custom message.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Use res.status(404) and res.json() to send a 404 response.', order: 1 }],
      order: 5
    });

    const exercise6 = await Exercise.create({
      courseId: course._id,
      title: 'Middleware Function',
      description: 'Create a simple middleware that logs the request path and method.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Create a middleware function that logs req.path and req.method.', order: 1 }],
      order: 6
    });

    const exercise7 = await Exercise.create({
      courseId: course._id,
      title: 'Error Handling Middleware',
      description: 'Add error handling middleware to catch and log errors.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Add an error handling middleware with 4 params (err, req, res, next).', order: 1 }],
      order: 7
    });

    const exercise8 = await Exercise.create({
      courseId: course._id,
      title: 'JSON Body Parsing',
      description: 'Use express.json() middleware to parse incoming JSON requests.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Add app.use(express.json()) before routes that handle JSON.', order: 1 }],
      order: 8
    });

    const exercise9 = await Exercise.create({
      courseId: course._id,
      title: 'Route Parameters',
      description: 'Create a route that accepts a dynamic parameter and returns it.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: 'Server running on port 5000\\n',
      hints: [{ text: 'Use route parameters like /:id and req.params.id.', order: 1 }],
      order: 9
    });

    const exercise10 = await Exercise.create({
      courseId: course._id,
      title: 'Array of Responses',
      description: 'Create a route that returns an array of items.',
      initialCode: `const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
  res.send('Hello World');
});

app.get('/api/version', (req, res) => {
  res.json({ version: '1.0.0' });
});

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});`,
      expectedOutput: '[{"id":1,"name":"Item 1"},{"id":2,"name":"Item 2"}]\\n',
      hints: [{ text: 'Create an array of objects and return it with res.json().', order: 1 }],
      order: 10
    });

    // 3. Link exercises to the course
    await Course.findByIdAndUpdate(course._id, { 
        $push: { exercises: [exercise1._id, exercise2._id, exercise3._id, exercise4._id, exercise5._id, exercise6._id, exercise7._id, exercise8._id, exercise9._id, exercise10._id] }
    });


    // 4. Create Users
    const hashedPassword = await bcrypt.hash('demo', 10);
    const demoUser = await User.create({
      username: 'demo',
      email: 'demo@example.com',
      password: hashedPassword,
      progress: {
        currentCourse: course._id.toString(),
        completedExercises: [],
        currentExercise: exercise1._id
      }
    });
    console.log('✅ Demo User created for progression testing.');

    console.log('\\n============================================');
    console.log('✨ Database seeding finished successfully!');
    console.log('============================================');

  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    throw error;
  }
}

// Only run seed if called directly
if (require.main === module) {
  console.log('--- Starting Database Seed Process ---');
  mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codeacademy', {
    useNewUrlParser: true,
    useUnifiedTopology: true
  })
  .then(() => {
    setTimeout(async () => {
      await seedData();
    }, 500);
  }).catch(err => {
    console.error('❌ Failed to connect to MongoDB:', err);
    process.exit(1);
  });
}

module.exports = seedData;