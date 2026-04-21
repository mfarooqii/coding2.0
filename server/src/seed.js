require('dotenv').config();
const mongoose = require('mongoose');
const Exercise = require('./models/Exercise');
const Progress = require('./models/Progress');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codeacademy')
  .then(async () => {
    console.log('✅ MongoDB Connected Successfully');

    // Clear existing exercises
    await Exercise.deleteMany({});
    console.log('🗑️  Cleared existing exercises');

    // All 35 Express.js exercises from basic to senior level
    const exercises = [
      // === BEGINNER LEVEL (Exercises 1-8) ===
      {
        exerciseId: '1',
        courseId: 'expressjs/basic',
        title: 'Setup Express Server',
        description: 'Create a basic Express server and handle the first route',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ message: 'Hello World' }),
        hints: [
          'Use app.get() to define a route',
          'Use res.json() to return a JSON response',
          'Try: app.get(\'/\', (req, res) => res.json({ message: \'Hello World\' }))'
        ],
        order: 1
      },
      {
        exerciseId: '2',
        courseId: 'expressjs/basic',
        title: 'First Route',
        description: 'Define a simple GET route that returns "Hello World"',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ message: 'Hello World' }),
        hints: [
          'Use app.get(\'/\', callback)',
          'The callback receives (req, res)',
          'Use res.json() to return JSON'
        ],
        order: 2
      },
      {
        exerciseId: '3',
        courseId: 'expressjs/basic',
        title: 'Route Parameters',
        description: 'Handle URL parameters with :id and return the user ID',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ userId: '123' }),
        hints: [
          'Use app.get(\'/user/:id\', callback)',
          'Access the parameter with req.params.id',
          'Return: res.json({ userId: req.params.id })'
        ],
        order: 3
      },
      {
        exerciseId: '4',
        courseId: 'expressjs/basic',
        title: 'Query Parameters',
        description: 'Parse query strings with req.query and return the message',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ message: 'Welcome!' }),
        hints: [
          'Use app.get(\'/greet\', callback)',
          'Access query params with req.query.message',
          'Return: res.json({ message: req.query.message })'
        ],
        order: 4
      },
      {
        exerciseId: '5',
        courseId: 'expressjs/basic',
        title: 'POST Request',
        description: 'Handle POST data with req.body and return the name',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ name: 'John' }),
        hints: [
          'Use app.post(\'/user\', callback)',
          'Access POST body with req.body.name',
          'Return: res.json({ name: req.body.name })'
        ],
        order: 5
      },
      {
        exerciseId: '6',
        courseId: 'expressjs/basic',
        title: 'JSON Response',
        description: 'Return a JSON object with res.json() and a success message',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ success: true, data: 'test' }),
        hints: [
          'Use app.get(\'/api/data\', callback)',
          'Return: res.json({ success: true, data: \'test\' })',
          'Make sure to include the success property'
        ],
        order: 6
      },
      {
        exerciseId: '7',
        courseId: 'expressjs/basic',
        title: 'Error Handling',
        description: 'Implement a 404 handler for undefined routes',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ error: 'Not Found' }),
        hints: [
          'Use app.use((err, req, res, next) => {...})',
          'Check if req.path is not defined',
          'Return: res.json({ error: \'Not Found\' })'
        ],
        order: 7
      },
      {
        exerciseId: '8',
        courseId: 'expressjs/basic',
        title: 'Static Files',
        description: 'Serve static files with express.static()',
        difficulty: 'beginner',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ served: true, path: '/public' }),
        hints: [
          'Use app.use(express.static(\'./public\'))',
          'This serves files from the public directory',
          'Return: res.json({ served: true, path: \'/public\' })'
        ],
        order: 8
      },

      // === INTERMEDIATE LEVEL (Exercises 9-18) ===
      {
        exerciseId: '9',
        courseId: 'expressjs/basic',
        title: 'Multiple Routes',
        description: 'Organize routes with app.get() chaining for different endpoints',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ routes: ['home', 'about', 'contact'] }),
        hints: [
          'Define multiple routes: app.get(\'/\')',
          'app.get(\'/about\')',
          'app.get(\'/contact\')',
          'Return an array of route names'
        ],
        order: 9
      },
      {
        exerciseId: '10',
        courseId: 'expressjs/basic',
        title: 'Route Middleware',
        description: 'Add logging middleware that runs before each route',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ logged: true, path: '/test' }),
        hints: [
          'Use app.use((req, res, next) => {...})',
          'Log req.path to show the route being accessed',
          'Call next() to continue to the next middleware/route'
        ],
        order: 10
      },
      {
        exerciseId: '11',
        courseId: 'expressjs/basic',
        title: 'Custom Middleware',
        description: 'Create a reusable middleware function that validates requests',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ validated: true, method: 'GET' }),
        hints: [
          'Create a function: const validate = (req, res, next) => {...}',
          'Check req.method and call next() if valid',
          'Use app.use(validate) to apply it'
        ],
        order: 11
      },
      {
        exerciseId: '12',
        courseId: 'expressjs/basic',
        title: 'Error Middleware',
        description: 'Implement error-handling middleware that catches errors',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ error: 'Something went wrong' }),
        hints: [
          'Error middleware has 4 parameters: (err, req, res, next)',
          'Create an error: throw new Error(\'error message\')',
          'Handle it: app.use((err, req, res, next) => {...})'
        ],
        order: 12
      },
      {
        exerciseId: '13',
        courseId: 'expressjs/basic',
        title: 'Route Groups',
        description: 'Group routes by feature using route prefixes',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ users: true, posts: true }),
        hints: [
          'Use app.get(\'/api/users/:id\', callback)',
          'Use app.get(\'/api/posts/:id\', callback)',
          'Return: res.json({ users: true, posts: true })'
        ],
        order: 13
      },
      {
        exerciseId: '14',
        courseId: 'expressjs/basic',
        title: 'Nested Routes',
        description: 'Create nested route structure for organizing endpoints',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ nested: true, path: '/users/123/posts' }),
        hints: [
          'Use app.get(\'/users/:userId/posts/:postId\', callback)',
          'Access nested params: req.params.userId, req.params.postId',
          'Return: res.json({ nested: true, path: \'/users/123/posts\' })'
        ],
        order: 14
      },
      {
        exerciseId: '15',
        courseId: 'expressjs/basic',
        title: 'Route Order',
        description: 'Demonstrate the importance of route ordering in Express',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ matched: '/test' }),
        hints: [
          'Define /test route first',
          'Then define /:id route',
          'Access /test will match the specific route first',
          'Return: res.json({ matched: req.path })'
        ],
        order: 15
      },
      {
        exerciseId: '16',
        courseId: 'expressjs/basic',
        title: 'Request/Response',
        description: 'Access req and res properties to manipulate the request',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ method: 'GET', url: '/api/test' }),
        hints: [
          'Access req.method to get HTTP method',
          'Access req.url to get the request path',
          'Return: res.json({ method: req.method, url: req.url })'
        ],
        order: 16
      },
      {
        exerciseId: '17',
        courseId: 'expressjs/basic',
        title: 'Response Methods',
        description: 'Use different response methods: send(), end(), status()',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ status: 200, content: 'OK' }),
        hints: [
          'Use res.status(200).send(\'OK\')',
          'Or use res.send(\'OK\') directly',
          'Return: res.json({ status: 200, content: \'OK\' })'
        ],
        order: 17
      },
      {
        exerciseId: '18',
        courseId: 'expressjs/basic',
        title: 'Content-Type',
        description: 'Set and verify Content-Type headers in responses',
        difficulty: 'intermediate',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ contentType: 'application/json' }),
        hints: [
          'Use res.setHeader(\'Content-Type\', \'application/json\')',
          'Or use res.json() which sets it automatically',
          'Return: res.json({ contentType: \'application/json\' })'
        ],
        order: 18
      },

      // === ADVANCED LEVEL (Exercises 19-27) ===
      {
        exerciseId: '19',
        courseId: 'expressjs/basic',
        title: 'Express Router',
        description: 'Create and mount a custom router for organizing routes',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ router: true, mounted: true }),
        hints: [
          'Create: const router = express.Router()',
          'Add routes: router.get(\'/\')',
          'Mount: app.use(\'/api\', router)',
          'Return: res.json({ router: true, mounted: true })'
        ],
        order: 19
      },
      {
        exerciseId: '20',
        courseId: 'expressjs/basic',
        title: 'Router Middleware',
        description: 'Add middleware specific to a router instance',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ routerMiddleware: true, path: '/api/test' }),
        hints: [
          'Create router: const router = express.Router()',
          'Add middleware: router.use((req, res, next) => {...})',
          'Mount: app.use(\'/api\', router)',
          'Return: res.json({ routerMiddleware: true, path: req.path })'
        ],
        order: 20
      },
      {
        exerciseId: '21',
        courseId: 'expressjs/basic',
        title: 'Route Guards',
        description: 'Implement route protection with authentication checks',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ protected: true, authenticated: true }),
        hints: [
          'Create auth middleware: const auth = (req, res, next) => {...}',
          'Check for token: req.headers.authorization',
          'Call next() if authenticated, else res.status(401)',
          'Return: res.json({ protected: true, authenticated: true })'
        ],
        order: 21
      },
      {
        exerciseId: '22',
        courseId: 'expressjs/basic',
        title: 'Async Routes',
        description: 'Handle async operations like database calls in routes',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ async: true, data: 'fetched' }),
        hints: [
          'Use async/await in route handler',
          'Example: async (req, res) => { const data = await fetchData(); }',
          'Return: res.json({ async: true, data: \'fetched\' })'
        ],
        order: 22
      },
      {
        exerciseId: '23',
        courseId: 'expressjs/basic',
        title: 'Route Validation',
        description: 'Validate request data before processing the route',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ validated: true, name: 'John', age: 30 }),
        hints: [
          'Check req.body.name exists',
          'Check req.body.age is a number',
          'Return validated data: res.json({ validated: true, ...req.body })'
        ],
        order: 23
      },
      {
        exerciseId: '24',
        courseId: 'expressjs/basic',
        title: 'Route Documentation',
        description: 'Add JSDoc comments to routes for documentation',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ documented: true, endpoint: '/api/users' }),
        hints: [
          'Add JSDoc: /** @route GET /api/users */',
          'Add to route: app.get(\'/api/users\', ...)',
          'Return: res.json({ documented: true, endpoint: req.path })'
        ],
        order: 24
      },
      {
        exerciseId: '25',
        courseId: 'expressjs/basic',
        title: 'Route Testing',
        description: 'Write tests for route handlers using mock requests',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ tested: true, status: 200 }),
        hints: [
          'Create test function: const test = (route, expected) => {...}',
          'Make request: app.get(route, (req, res) => {...})',
          'Return: res.json({ tested: true, status: 200 })'
        ],
        order: 25
      },
      {
        exerciseId: '26',
        courseId: 'expressjs/basic',
        title: 'Route Optimization',
        description: 'Optimize route performance by reducing unnecessary operations',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ optimized: true, cached: true }),
        hints: [
          'Cache expensive operations outside route handler',
          'Use const cache = { ... } before routes',
          'Return: res.json({ optimized: true, cached: true })'
        ],
        order: 26
      },
      {
        exerciseId: '27',
        courseId: 'expressjs/basic',
        title: 'Route Security',
        description: 'Implement basic security measures like rate limiting',
        difficulty: 'advanced',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ secure: true, rateLimited: true }),
        hints: [
          'Use express-rate-limit: const rateLimit = require(\'express-rate-limit\')',
          'Create limiter: const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })',
          'Apply: app.use(limiter)',
          'Return: res.json({ secure: true, rateLimited: true })'
        ],
        order: 27
      },

      // === SENIOR LEVEL (Exercises 28-35) ===
      {
        exerciseId: '28',
        courseId: 'expressjs/basic',
        title: 'Express Ecosystem',
        description: 'Integrate with popular Express packages like cors and helmet',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ ecosystem: true, packages: ['cors', 'helmet'] }),
        hints: [
          'Install: npm install cors helmet',
          'Use: app.use(cors())',
          'Use: app.use(helmet())',
          'Return: res.json({ ecosystem: true, packages: [\'cors\', \'helmet\'] })'
        ],
        order: 28
      },
      {
        exerciseId: '29',
        courseId: 'expressjs/basic',
        title: 'Express Best Practices',
        description: 'Follow Express.js best practices for code organization',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ bestPractices: true, organized: true }),
        hints: [
          'Separate routes into files',
          'Use middleware modules',
          'Keep routes organized by feature',
          'Return: res.json({ bestPractices: true, organized: true })'
        ],
        order: 29
      },
      {
        exerciseId: '30',
        courseId: 'expressjs/basic',
        title: 'Express Performance',
        description: 'Optimize Express application performance with compression',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ performance: true, compressed: true }),
        hints: [
          'Install: npm install compression',
          'Use: app.use(compression())',
          'Enable gzip compression for responses',
          'Return: res.json({ performance: true, compressed: true })'
        ],
        order: 30
      },
      {
        exerciseId: '31',
        courseId: 'expressjs/basic',
        title: 'Express Security',
        description: 'Implement security best practices like CORS and helmet',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ security: true, cors: true, helmet: true }),
        hints: [
          'Use: app.use(cors())',
          'Use: app.use(helmet())',
          'Set security headers',
          'Return: res.json({ security: true, cors: true, helmet: true })'
        ],
        order: 31
      },
      {
        exerciseId: '32',
        courseId: 'expressjs/basic',
        title: 'Express Testing',
        description: 'Implement comprehensive testing strategies for Express apps',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ testing: true, coverage: true }),
        hints: [
          'Use: const request = require(\'supertest\')',
          'Test routes: request(app).get(\'/\')',
          'Assert responses: expect(res).to.have.status(200)',
          'Return: res.json({ testing: true, coverage: true })'
        ],
        order: 32
      },
      {
        exerciseId: '33',
        courseId: 'expressjs/basic',
        title: 'Express Deployment',
        description: 'Configure Express for production deployment',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ deployed: true, env: 'production' }),
        hints: [
          'Set: process.env.NODE_ENV = \'production\'',
          'Use: app.set(\'trust proxy\', 1)',
          'Enable: app.use(express.env(\'NODE_ENV\', \'production\'))',
          'Return: res.json({ deployed: true, env: process.env.NODE_ENV })'
        ],
        order: 33
      },
      {
        exerciseId: '34',
        courseId: 'expressjs/basic',
        title: 'Express Monitoring',
        description: 'Implement monitoring and logging for Express applications',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ monitoring: true, logged: true }),
        hints: [
          'Use: const morgan = require(\'morgan\')',
          'Log: app.use(morgan(\'dev\'))',
          'Log requests: console.log(req.method, req.path)',
          'Return: res.json({ monitoring: true, logged: true })'
        ],
        order: 34
      },
      {
        exerciseId: '35',
        courseId: 'expressjs/basic',
        title: 'Express Maintenance',
        description: 'Implement maintenance and scaling strategies for Express apps',
        difficulty: 'senior',
        initialCode: `const express = require('express');
const app = express();

// TODO: Add your code here
`,
        expectedReturn: JSON.stringify({ maintenance: true, scaled: true }),
        hints: [
          'Use clustering: require(\'cluster\')',
          'Implement health checks',
          'Set up monitoring dashboards',
          'Return: res.json({ maintenance: true, scaled: true })'
        ],
        order: 35
      }
    ];

    // Insert all exercises
    await Exercise.insertMany(exercises);
    console.log(`✅ Inserted ${exercises.length} exercises`);

    // Create default progress for test user
    await Progress.create({
      userId: 'test-user',
      courseId: 'expressjs/basic',
      completedExercises: [],
      currentExerciseId: null
    });
    console.log('✅ Created default progress record');

    console.log('🎉 Seed completed successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Seed Error:', err);
    process.exit(1);
  });
