const mockDb = require('./mockDb');
const bcrypt = require('bcrypt');

// Re-seed the database before starting
mockDb.reseed();

async function seedMockDb() {
  try {
    console.log('--- Starting Mock Database Seed Process ---');

    const db = mockDb.getDb();

    // 1. Create Course
    const course = await db.addCourse({
      title: 'Express.js Fundamentals',
      description: 'A comprehensive course covering basic Express setup and API design.',
    });
    console.log('✅ Course created successfully:', course._id);

    // 2. Create Exercises
    const exercises = [];
    const exerciseData = [
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      }
    ];

    for (const data of exerciseData) {
      const exercise = await db.addExercise({
        courseId: course._id,
        ...data
      });
      exercises.push(exercise);
      console.log('✅ Exercise created:', exercise.title);
    }

    // 3. Create Demo User
    const hashedPassword = await bcrypt.hash('demo', 10);
    const adminUser = await db.addUser({
      username: 'admin',
      email: 'admin@example.com',
      password: hashedPassword,
    });
    console.log('✅ Admin User created for progression testing.');

    const demoUser = await db.addUser({
      username: 'demo',
      email: 'demo@example.com',
      password: hashedPassword,
    });
    console.log('✅ Demo User created for progression testing.');

    console.log('\\n============================================');
    console.log('✨ Mock database seeding finished successfully!');
    console.log('============================================');
    console.log('\\nDemo Credentials:');
    console.log('  Email: demo@example.com');
    console.log('  Password: demo');

  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    throw error;
  }
}

// Only run seed if called directly
if (require.main === module) {
  seedMockDb();
}

module.exports = seedMockDb;
