'use strict';
/**
 * Express Chapter 2 — Middleware
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'ex-ch-2', order: 2,
      title: 'Middleware',
      description: 'Middleware is the heart of Express. Every cross-cutting concern — logging, auth, validation, error handling — lives here.',
      exercises: [
        {
          id: 'ex-2-1', order: 1,
          title: 'Writing Custom Middleware',
          description: 'Middleware is the secret sauce of Express. Every request flows through a pipeline of functions before hitting your route. Once you get this, you\'ll understand how logging, auth, validation, and dozens of other real-world patterns actually work.',
          instructions: `Write these middleware functions and apply them:

1. \`requestLogger\` – logs \`"[METHOD] /path"\` using console.log, then calls next()
2. \`addTimestamp\` – adds \`req.timestamp = new Date().toISOString()\`, then next()
3. \`addRequestId\` – adds \`req.id = Math.random().toString(36).slice(2)\`, then next()

Then create a \`GET /info\` route that uses all three and returns \`{ method, path, timestamp, requestId }\`.

**How to think about it:** Middleware is just a function with three params: \`(req, res, next)\`. It runs, does stuff, then MUST call \`next()\` to pass control to the next function in line. Forget \`next()\`? Request hangs forever. Classic bug.`,
          initialCode: `const express = require('express');
const app = express();

// 1. Logger
function requestLogger(req, res, next) {
}

// 2. Add timestamp
function addTimestamp(req, res, next) {
}

// 3. Add request ID
function addRequestId(req, res, next) {
}

// Apply all middleware globally
app.use(requestLogger);
app.use(addTimestamp);
app.use(addRequestId);

// Route that uses the enriched req object
app.get('/info', (req, res) => {
});

app.listen(3000);`,
          hints: [
            'Middleware signature: function(req, res, next) { ... next(); }',
            'Always call next() or the request will hang forever',
            'You can attach anything to req: req.myData = value',
            'The /info handler can access req.timestamp and req.id set by previous middleware'
          ],
          solution: `const express = require('express');
const app = express();

function requestLogger(req, res, next) {
  console.log(\`[\${req.method}] \${req.path}\`);
  next();
}
function addTimestamp(req, res, next) {
  req.timestamp = new Date().toISOString();
  next();
}
function addRequestId(req, res, next) {
  req.id = Math.random().toString(36).slice(2);
  next();
}

app.use(requestLogger);
app.use(addTimestamp);
app.use(addRequestId);

app.get('/info', (req, res) => {
  res.json({ method: req.method, path: req.path, timestamp: req.timestamp, requestId: req.id });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /info returns expected fields', code: `const r=__request('GET','/info'); if(!r.body) throw new Error('no body'); if(r.body.method!=='GET') throw new Error('method: '+r.body.method); if(!r.body.timestamp) throw new Error('missing timestamp'); if(!r.body.requestId) throw new Error('missing requestId');` },
            { description: 'Middleware chain runs in order', code: `const r1=__request('GET','/info'); const r2=__request('GET','/info'); if(r1.body.requestId===r2.body.requestId) throw new Error('requestId should be unique per request');` }
          ]
        },
        {
          id: 'ex-2-2', order: 2,
          title: 'Error Handling Middleware',
          description: 'Express has a special convention for error handling: a 4-parameter middleware (err, req, res, next). This is where you centralize all error responses.',
          instructions: `Build a complete error handling setup:

1. Create a helper \`createError(statusCode, message)\` that returns an Error object with a statusCode property
2. Write an \`asyncHandler(fn)\` wrapper that catches async errors and calls next(err)
3. Create a route \`GET /users/:id\` that uses asyncHandler; if id < 1 throw a 400 error; if id > 100 throw a 404 error
4. Write the error handler middleware (4 params) that returns \`{ error: err.message, code: err.statusCode || 500 }\``,
          initialCode: `const express = require('express');
const app = express();

// Creates an error with a status code attached
function createError(statusCode, message) {
}

// Wraps an async route to catch errors and pass to next()
function asyncHandler(fn) {
  return (req, res, next) => {
    // Call fn and catch any promise rejection
  };
}

app.get('/users/:id', asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id);
  // Throw errors for invalid/missing users
  res.json({ userId: id, name: 'Alice' });
}));

// Error handling middleware (must have 4 parameters!)
app.use(function errorHandler(err, req, res, next) {
});

app.listen(3000);`,
          hints: [
            'createError: const err = new Error(message); err.statusCode = statusCode; return err;',
            'asyncHandler: return (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next)',
            'The error handler MUST have exactly 4 parameters to be recognized by Express',
            'Use err.statusCode || 500 to fall back to 500 when no status code is set'
          ],
          solution: `const express = require('express');
const app = express();

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

app.get('/users/:id', asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id);
  if (id < 1) throw createError(400, 'Invalid user ID');
  if (id > 100) throw createError(404, 'User not found');
  res.json({ userId: id, name: 'Alice' });
}));

app.use(function errorHandler(err, req, res, next) {
  res.status(err.statusCode || 500).json({ error: err.message, code: err.statusCode || 500 });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Valid user ID returns 200', code: `const r=await __requestAsync('GET','/users/5'); if(r.status!==200) throw new Error('status '+r.status); if(!r.body||!r.body.userId) throw new Error(JSON.stringify(r.body));` },
            { description: 'ID < 1 returns 400 error', code: `const r=await __requestAsync('GET','/users/0'); if(r.status!==400) throw new Error('should be 400, got '+r.status); if(!r.body||!r.body.error) throw new Error(JSON.stringify(r.body));` },
            { description: 'ID > 100 returns 404 error', code: `const r=await __requestAsync('GET','/users/999'); if(r.status!==404) throw new Error('should be 404, got '+r.status);` }
          ]
        },
        {
          id: 'ex-2-3', order: 3,
          title: 'Validation Middleware',
          description: 'Never trust user input. Validation middleware ensures data integrity before it reaches your business logic.',
          instructions: `Build a reusable validation system:

1. \`requireFields(...fields)\` – middleware factory that checks req.body has all required fields; returns 400 with \`{ error: "Missing fields", missing: [...] }\` if any are missing
2. \`validateTypes(schema)\` – checks each field matches expected type; schema = \`{ name: 'string', age: 'number' }\`; returns 400 with details on type mismatch
3. Apply both to \`POST /register\` which expects \`{ username: string, email: string, age: number }\``,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function requireFields(...fields) {
  return (req, res, next) => {
    // Check all fields exist in req.body
  };
}

function validateTypes(schema) {
  return (req, res, next) => {
    // Check types match schema
    // e.g., schema = { name: 'string', age: 'number' }
  };
}

app.post(
  '/register',
  requireFields('username', 'email', 'age'),
  validateTypes({ username: 'string', email: 'string', age: 'number' }),
  (req, res) => {
    res.status(201).json({ registered: true, ...req.body });
  }
);

app.listen(3000);`,
          hints: [
            'requireFields: const missing = fields.filter(f => req.body[f] === undefined || req.body[f] === null)',
            'If missing.length > 0: return res.status(400).json({ error: "Missing fields", missing })',
            'validateTypes: Object.entries(schema).forEach(([field, type]) => { if (typeof req.body[field] !== type) ... })',
            'Collect ALL type errors, not just the first: const errors = []; then if(errors.length) return res.status(400).json({...})'
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

function requireFields(...fields) {
  return (req, res, next) => {
    const missing = fields.filter(f => req.body == null || req.body[f] == null || req.body[f] === '');
    if (missing.length) return res.status(400).json({ error: 'Missing fields', missing });
    next();
  };
}

function validateTypes(schema) {
  return (req, res, next) => {
    const errors = [];
    Object.entries(schema).forEach(([field, type]) => {
      if (req.body[field] !== undefined && typeof req.body[field] !== type) {
        errors.push({ field, expected: type, got: typeof req.body[field] });
      }
    });
    if (errors.length) return res.status(400).json({ error: 'Type mismatch', errors });
    next();
  };
}

app.post('/register',
  requireFields('username', 'email', 'age'),
  validateTypes({ username: 'string', email: 'string', age: 'number' }),
  (req, res) => res.status(201).json({ registered: true, ...req.body })
);

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Valid body returns 201', code: `const r=__request('POST','/register',{body:{username:'alice',email:'a@b.com',age:25}}); if(r.status!==201) throw new Error('status '+r.status+': '+JSON.stringify(r.body));` },
            { description: 'Missing fields returns 400 with list', code: `const r=__request('POST','/register',{body:{username:'alice'}}); if(r.status!==400) throw new Error('should 400: '+r.status); if(!r.body.missing||!Array.isArray(r.body.missing)) throw new Error(JSON.stringify(r.body));` },
            { description: 'Wrong type returns 400', code: `const r=__request('POST','/register',{body:{username:'alice',email:'a@b.com',age:'twenty'}}); if(r.status!==400) throw new Error('should 400 for wrong type: '+r.status);` }
          ]
        }
      ]
    };
