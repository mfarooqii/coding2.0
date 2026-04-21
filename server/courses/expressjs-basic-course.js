module.exports = [
  {
    courseId: 'expressjs/basic',
    title: 'Express.js Basics - Complete Course',
    description: 'Master Express.js from beginner to senior developer level through practical exercises.',
    exercises: [
      // BEGINNER LEVEL
      {
        exerciseId: '1',
        title: 'Exercise 1: Your First Express Server',
        description: 'Create a basic Express server that responds with "Hello, World!" when you visit the root URL.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add route for root URL
app.get('/', (req, res) => {
  res.send('');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Hello, World!',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'No runtime errors': {
            type: 'notContains',
            expected: '[error]'
          },
          'Response configured': {
            type: 'contains',
            expected: 'res.send'
          }
        },
        hints: [
          { text: 'Use res.send() to send a response', order: 1 },
          { text: 'The response should be "Hello, World!"', order: 2 },
          { text: 'Use app.get(\'/\', callback) for the root route', order: 3 }
        ],
        order: 1
      },
      {
        exerciseId: '2',
        title: 'Exercise 2: Dynamic Routes',
        description: 'Create a route that displays a user\'s name based on the URL parameter.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Create dynamic route for /user/:name
app.get('/user/:name', (req, res) => {
  res.send('');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Welcome, John!',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'No runtime errors': {
            type: 'notContains',
            expected: '[error]'
          },
          'Dynamic route configured': {
            type: 'contains',
            expected: '/user/:name'
          }
        },
        hints: [
          { text: 'Use req.params.name to get the name from URL', order: 1 },
          { text: 'Create a greeting message with the user\'s name', order: 2 }
        ],
        order: 2
      },
      // INTERMEDIATE LEVEL
      {
        exerciseId: '3',
        title: 'Exercise 3: Multiple Routes',
        description: 'Create multiple routes for different pages: home, about, and contact.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add routes for /, /about, and /contact
app.get('/', (req, res) => {
  res.send('');
});

app.get('/about', (req, res) => {
  res.send('');
});

app.get('/contact', (req, res) => {
  res.send('');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Home page loaded',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'No runtime errors': {
            type: 'notContains',
            expected: '[error]'
          },
          'Multiple routes configured': {
            type: 'contains',
            expected: '/about'
          }
        },
        hints: [
          { text: 'Use different paths for each route: \'/\', \'/about\', \'/contact\'', order: 1 },
          { text: 'Each route should return a different message', order: 2 }
        ],
        order: 3
      },
      {
        exerciseId: '4',
        title: 'Exercise 4: JSON Middleware',
        description: 'Configure Express to parse JSON request bodies.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add JSON middleware
app.use();

app.post('/submit', (req, res) => {
  res.json({ received: req.body });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'JSON body parsed successfully',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'No runtime errors': {
            type: 'notContains',
            expected: '[error]'
          },
          'JSON middleware configured': {
            type: 'contains',
            expected: 'express.json'
          }
        },
        hints: [
          { text: 'Use app.use(express.json()) to parse JSON', order: 1 }
        ],
        order: 4
      },
      // ADVANCED LEVEL
      {
        exerciseId: '5',
        title: 'Exercise 5: Error Handling Middleware',
        description: 'Create a custom error handling middleware to catch and display errors.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add error handling middleware
app.use((err, req, res, next) => {
  res.status(500).json({ error: '' });
});

app.get('/unsafe', (req, res) => {
  throw new Error('Something went wrong!');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Error caught and handled',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'Error handler configured': {
            type: 'contains',
            expected: 'res.status(500)'
          }
        },
        hints: [
          { text: 'Error middleware has 4 parameters: (err, req, res, next)', order: 1 },
          { text: 'Check if err exists before handling', order: 2 }
        ],
        order: 5
      },
      // SENIOR LEVEL
      {
        exerciseId: '6',
        title: 'Exercise 6: Authentication Middleware',
        description: 'Create a simple authentication middleware that checks for a token.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add authentication middleware
const authMiddleware = (req, res, next) => {
  // Check for token
  next();
};

app.get('/protected', authMiddleware, (req, res) => {
  res.json({ message: 'Access granted' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Access granted',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'Auth middleware configured': {
            type: 'contains',
            expected: 'req.headers.authorization'
          }
        },
        hints: [
          { text: 'Check if req.headers.authorization exists', order: 1 },
          { text: 'Call next() if authenticated, else call res.status(401)', order: 2 }
        ],
        order: 6
      },
      {
        exerciseId: '7',
        title: 'Exercise 7: Rate Limiting',
        description: 'Implement rate limiting to prevent abuse of your API.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.get('/api/data', limiter, (req, res) => {
  res.json({ data: 'Sensitive data' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Rate limiting configured',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'Rate limiter configured': {
            type: 'contains',
            expected: 'limiter'
          }
        },
        hints: [
          { text: 'Install express-rate-limit: npm install express-rate-limit', order: 1 },
          { text: 'Apply limiter middleware before the route', order: 2 }
        ],
        order: 7
      },
      {
        exerciseId: '8',
        title: 'Exercise 8: Database Integration',
        description: 'Connect Express to MongoDB using Mongoose and create a simple CRUD API.',
        initialCode: `const express = require('express');
const mongoose = require('mongoose');
const app = express();

// TODO: Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/myapp');

// Define User model
const User = mongoose.model('User', {
  name: String,
  email: String
});

// TODO: Create GET /users route
app.get('/users', async (req, res) => {
  const users = await User.find();
  res.json(users);
});

// TODO: Create POST /users route
app.post('/users', async (req, res) => {
  const user = new User(req.body);
  await user.save();
  res.json(user);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Database connected and CRUD routes created',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'Database connected': {
            type: 'contains',
            expected: 'mongodb'
          },
          'User model defined': {
            type: 'contains',
            expected: 'mongoose.model'
          }
        },
        hints: [
          { text: 'Use mongoose.model() to define models', order: 1 },
          { text: 'Use async/await for database operations', order: 2 },
          { text: 'Use User.find() to get all users', order: 3 },
          { text: 'Use new User(req.body) to create a new user', order: 4 }
        ],
        order: 8
      },
      {
        exerciseId: '9',
        title: 'Exercise 9: RESTful API Best Practices',
        description: 'Implement proper HTTP status codes and response formats for a RESTful API.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Implement proper RESTful responses
app.get('/users', (req, res) => {
  res.json({ users: [] });
});

app.get('/users/:id', (req, res) => {
  res.json({ user: {} });
});

app.post('/users', (req, res) => {
  res.json({ user: {} });
});

app.put('/users/:id', (req, res) => {
  res.json({ user: {} });
});

app.delete('/users/:id', (req, res) => {
  res.json({ message: '' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'RESTful API with proper status codes',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'RESTful routes configured': {
            type: 'contains',
            expected: '/users'
          }
        },
        hints: [
          { text: 'Use 200 for success, 201 for created, 404 for not found', order: 1 },
          { text: 'Use 400 for bad request, 401 for unauthorized, 500 for server error', order: 2 }
        ],
        order: 9
      },
      {
        exerciseId: '10',
        title: 'Exercise 10: Advanced Middleware & Logging',
        description: 'Create custom middleware for logging requests and handling CORS.',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add logging middleware
const loggingMiddleware = (req, res, next) => {
  console.log('');
  next();
};

// TODO: Add CORS middleware
app.use(cors());

app.get('/api/data', (req, res) => {
  res.json({ data: 'Sample data' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`,
        expectedOutput: 'Logging and CORS configured',
        testStrategy: 'behavior-verification',
        testAssertions: {
          'Server startup logged': {
            type: 'contains',
            expected: 'Server running'
          },
          'Logging middleware configured': {
            type: 'contains',
            expected: 'console.log'
          }
        },
        hints: [
          { text: 'Install cors: npm install cors', order: 1 },
          { text: 'Log request method, URL, and timestamp in middleware', order: 2 }
        ],
        order: 10
      }
    ]
  }
];
