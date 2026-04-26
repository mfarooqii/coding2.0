'use strict';
/**
 * Express Chapter 16 — Error Handling & Logging Patterns
 * ----------------------------------
 * 6 exercises covering essential error handling patterns:
 * custom error classes, async error handlers, centralized logging,
 * request logging middleware, error monitoring, and graceful shutdown.
 *
 * Exercises:
 *  ex-16-1  Custom Error Classes
 *  ex-16-2  Async Error Handler Middleware
 *  ex-16-3  Centralized Request Logger
 *  ex-16-4  Request ID Tracking Middleware
 *  ex-16-5  Error Monitoring & Reporting
 *  ex-16-6  Graceful Shutdown Handler
 */

// Pattern A (ex-16-1): pure JS — no sandboxSetup, tests call student functions directly
// Pattern B (ex-16-2 to ex-16-6): Express exercises — sandboxSetup: MOCK_EXPRESS_SETUP

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports = {
  id: 'express-ch16',
  order: 16,
  title: 'Error Handling & Logging Patterns',
  description: 'Errors happen. Learn to handle them gracefully: custom error classes, async error handlers, centralized logging, request tracking, error monitoring, and graceful shutdown — the patterns that make production apps reliable.',

  exercises: [
    // ─── ex-16-1 ──── Custom Error Classes
    {
      id: 'ex-16-1', order: 1,
      title: 'Custom Error Classes',
      description: 'Standard Error objects are generic. Custom error classes provide context: status code, error message, and stack trace for better debugging.',
      instructions: `Build custom error classes:

1. NotFoundError extends Error — status 404, includes resource name
2. ValidationError extends Error — status 422, includes validation errors array
3. AuthenticationError extends Error — status 401, includes token message
4. createError(type, message, status, details) — factory function

Usage: throw new NotFoundError('User', 'User not found', 404, { userId })`,
      initialCode: `// Define custom error classes

class NotFoundError extends Error {
  constructor(resource, message, status, details) {
    super(message);
  }
}

class ValidationError extends Error {
  constructor(message, status, details) {
    super(message);
  }
}

class AuthenticationError extends Error {
  constructor(message, status, details) {
    super(message);
  }
}

function createError(type, message, status, details) {
  // Implement factory function
}`,
      hints: [
        'Call super(message) in constructor',
        'Set this.name to the error class name',
        'Store status, resource, details as instance properties',
        'Factory: return new specificErrorClass(message, status, details)'
      ],
      solution: `class NotFoundError extends Error {
  constructor(resource, message, status, details) {
    super(message);
    this.name = 'NotFoundError';
    this.resource = resource;
    this.status = status;
    this.details = details;
  }
}

class ValidationError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ValidationError';
    this.status = status;
    this.details = details;
  }
}

class AuthenticationError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'AuthenticationError';
    this.status = status;
    this.details = details;
  }
}

function createError(type, message, status, details) {
  const errors = {
    NotFound: NotFoundError,
    Validation: ValidationError,
    Authentication: AuthenticationError
  };
  const ErrorClass = errors[type] || Error;
  if (type === 'NotFound') return new ErrorClass(type, message, status, details);
  return new ErrorClass(message, status, details);
}`,
      testMode: 'sync',
      tests: [
        { description: 'NotFoundError has correct properties', code: `const e=new NotFoundError('User','Not found',404,{userId:123}); if(e.name!=='NotFoundError'||e.status!==404||e.resource!=='User'||!e.details||e.details.userId!==123) throw new Error('properties wrong: '+JSON.stringify({name:e.name,status:e.status,resource:e.resource,details:e.details}));` },
        { description: 'ValidationError includes errors array', code: `const e=new ValidationError('Invalid input',422,[{field:'email',message:'invalid'}]); if(e.name!=='ValidationError'||!Array.isArray(e.details)||e.details.length!==1) throw new Error('validation details wrong: '+JSON.stringify({name:e.name,details:e.details}));` },
        { description: 'createError factory returns correct type', code: `const e=createError('NotFound','Missing user',404,{id:99}); if(e.name!=='NotFoundError'||e.status!==404) throw new Error('factory wrong: name='+e.name+' status='+e.status);` }
      ]
    },

    // ─── ex-16-2 ──── Async Error Handler Middleware
    {
      id: 'ex-16-2', order: 2,
      title: 'Async Error Handler Middleware',
      description: 'Express error handlers come after all routes and take 4 arguments (err, req, res, next). They must call res.send() or res.json() — never next().',
      instructions: `Build error handling middleware:

1. Create errorHandler(err, req, res, next) that:
   - Checks if error is an instance of custom errors
   - NotFoundError → 404 with resource name in message
   - ValidationError → 422 with details array
   - AuthenticationError → 401 with auth message
   - Default → 500 with sanitized error message
2. Always call res.json() with { error, message, details? }
3. Set appropriate status code
4. Never call next() in error handler`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

// Routes that throw errors
app.get('/not-found', (req, res) => {
  throw new NotFoundError('Resource', 'Resource not found', 404, { id: req.params.id });
});

app.post('/validate', (req, res) => {
  if (!req.body.email) {
    throw new ValidationError('Email is required', 422, [{ field: 'email', message: 'required' }]);
  }
  res.json({ ok: true });
});

app.get('/auth-required', (req, res) => {
  throw new AuthenticationError('Not authenticated', 401, { message: 'Please login first' });
});

// TODO: Implement error handler middleware
app.use((err, req, res, next) => {
  // Implement error handling
});

app.listen(3000);`,
      hints: [
        'Error handler must have 4 parameters: (err, req, res, next)',
        'Check error.name or instanceof to determine error type',
        'NotFoundError: res.status(404).json({ error: Not Found, message: err.resource + not found })',
        'ValidationError: res.status(422).json({ error: Validation Failed, details: err.details })',
        'AuthenticationError: res.status(401).json({ error: Unauthorized, message: err.message })',
        'Default: res.status(500).json({ error: Internal Server Error, message: err.message })'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

class NotFoundError extends Error {
  constructor(resource, message, status, details) {
    super(message);
    this.name = 'NotFoundError';
    this.resource = resource;
    this.status = status;
    this.details = details;
  }
}

class ValidationError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ValidationError';
    this.status = status;
    this.details = details;
  }
}

class AuthenticationError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'AuthenticationError';
    this.status = status;
    this.details = details;
  }
}

app.get('/not-found', (req, res) => {
  throw new NotFoundError('Resource', 'Resource not found', 404, {});
});

app.post('/validate', (req, res) => {
  if (!req.body.email) {
    throw new ValidationError('Email is required', 422, [{ field: 'email', message: 'required' }]);
  }
  res.json({ ok: true });
});

app.get('/auth-required', (req, res) => {
  throw new AuthenticationError('Not authenticated', 401, { message: 'Please login first' });
});

app.use((err, req, res, next) => {
  const response = { error: err.name || 'Error' };

  if (err.name === 'NotFoundError') {
    response.status = 404;
    response.message = err.resource + ' not found';
  } else if (err.name === 'ValidationError') {
    response.status = 422;
    response.message = err.message;
    response.details = err.details;
  } else if (err.name === 'AuthenticationError') {
    response.status = 401;
    response.message = err.message;
  } else {
    response.status = 500;
    response.message = err.message || 'Internal server error';
  }

  res.status(response.status).json(response);
});

app.listen(3000);`,
      sandboxSetup: MOCK_EXPRESS_SETUP,
      testMode: 'sync',
      tests: [
        { description: 'NotFound route returns 404', code: `const r=__request('GET','/not-found'); if(r.status!==404) throw new Error('expected 404, got: '+r.status);` },
        { description: 'Validation route returns 422 for missing email', code: `const r=__request('POST','/validate',{body:{}}); if(r.status!==422) throw new Error('expected 422, got: '+r.status);` },
        { description: 'Auth route returns 401', code: `const r=__request('GET','/auth-required'); if(r.status!==401) throw new Error('expected 401, got: '+r.status);` }
      ]
    },

    // ─── ex-16-3 ──── Centralized Request Logger
    {
      id: 'ex-16-3', order: 3,
      title: 'Centralized Request Logger',
      description: 'Logging every request with consistent format: timestamp, method, path, status, duration. Use for monitoring and debugging.',
      instructions: `Build request logging middleware:

1. Record start time on middleware execution
2. On response, calculate duration: Date.now() - startTime
3. Log format: { timestamp, method, path, status, duration }
4. Use console.log or custom logger function
5. Include user agent if present (req.headers['user-agent'])
6. Log 4xx/5xx errors with error message if available`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

// TODO: Implement request logging middleware
app.use((req, res, next) => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    // Log: { timestamp, method, path, status, duration, userAgent? }
  });

  next();
});

app.get('/users', (req, res) => {
  res.json({ users: [] });
});

app.get('/users/:id', (req, res) => {
  res.json({ user: { id: req.params.id, name: 'John' } });
});

app.listen(3000);`,
      hints: [
        'Use res.on("finish", ...) to log after response is sent',
        'Duration: Date.now() - startTime',
        'Include: timestamp, method, path, status, duration, userAgent',
        'Format: console.log(JSON.stringify(logObject))',
        'User agent: req.headers["user-agent"] || "none"'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

app.use((req, res, next) => {
  const startTime = Date.now();

  if (typeof res.on === 'function') {
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const log = {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        duration: duration,
        userAgent: req.headers['user-agent'] || 'none'
      };
      console.log(JSON.stringify(log));
    });
  }

  next();
});

app.get('/users', (req, res) => {
  res.json({ users: [] });
});

app.get('/users/:id', (req, res) => {
  res.json({ user: { id: req.params.id, name: 'John' } });
});

app.listen(3000);`,
      sandboxSetup: MOCK_EXPRESS_SETUP,
      testMode: 'sync',
      tests: [
        { description: 'GET /users returns 200 (logger does not block requests)', code: `const r=__request('GET','/users'); if(r.status!==200) throw new Error('expected 200, got: '+r.status); if(!r.body||!Array.isArray(r.body.users)) throw new Error('expected users array: '+JSON.stringify(r.body));` },
        { description: 'GET /users/:id returns user data', code: `const r=__request('GET','/users/42'); if(r.status!==200) throw new Error('expected 200, got: '+r.status); if(!r.body||!r.body.user||r.body.user.id!=='42') throw new Error('expected user with id 42: '+JSON.stringify(r.body));` }
      ]
    },

    // ─── ex-16-4 ──── Request ID Tracking Middleware
    {
      id: 'ex-16-4', order: 4,
      title: 'Request ID Tracking Middleware',
      description: 'Generate a unique request ID for each request. Attach to req for use in logs, errors, and tracing across middleware.',
      instructions: `Build request ID tracking middleware:

1. Generate unique ID: req.id = Date.now() + "-" + Math.random().toString(36).slice(2, 9)
2. Store on req object: req.id
3. Middleware can access req.id for logging
4. Error handlers can include req.id in error responses
5. Include req.id in response headers: X-Request-ID

Pattern: Each request gets a unique ID for tracing.`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

// TODO: Generate request ID
app.use((req, res, next) => {
  // Generate unique request ID
  // Store on req: req.id
  // Add to response header
  next();
});

app.get('/users', (req, res) => {
  res.json({ users: [] });
});

app.listen(3000);`,
      hints: [
        'Generate: req.id = Date.now() + "-" + Math.random().toString(36).slice(2, 9)',
        'Store on req: req.id = generatedId',
        'Header: res.set("X-Request-ID", req.id)',
        'Include in logs: console.log("Request", req.id, ...)'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

app.use((req, res, next) => {
  req.id = Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  res.set('X-Request-ID', req.id);
  next();
});

app.get('/users', (req, res) => {
  res.json({ users: [], requestId: req.id });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'X-Request-ID header set on response', code: `const r=__request('GET','/users'); if(!r.headers['x-request-id']) throw new Error('X-Request-ID header missing: '+JSON.stringify(r.headers));` },
        { description: 'Request ID format is correct (timestamp-random)', code: `const r=__request('GET','/users'); const id=r.headers['x-request-id']; if(!id||!id.includes('-')||id.length<10) throw new Error('invalid request ID format: '+id);` }
      ]
    },

    // ─── ex-16-5 ──── Error Monitoring & Reporting
    {
      id: 'ex-16-5', order: 5,
      title: 'Error Monitoring & Reporting',
      description: 'Capture errors with context (request ID, path, user agent) for monitoring systems. Send to a mock monitoring service.',
      instructions: `Build error monitoring middleware:

1. Create monitorError(options) factory where options includes:
   - serviceUrl: where to send error reports
   - apiKey: mock API key
2. On error, create error report with:
   - requestId: req.id
   - path: req.path
   - method: req.method
   - status: error status
   - message: error message
   - userAgent: req.headers['user-agent']
   - timestamp: ISO string
3. Send to monitoring service (mock fetch or console)
4. Return Promise that resolves after sending
5. Don't block request — send asynchronously`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

// TODO: Implement error monitoring
function monitorError(options) {
  return (err, req, res) => {
    // Create error report
    // Send to options.serviceUrl (mock)
  };
}

const monitoring = monitorError({
  serviceUrl: 'https://monitoring.example.com/api/errors',
  apiKey: 'secret-key'
});

app.use(monitoring);

app.get('/users', (req, res) => {
  // Simulate error
  throw new Error('Database connection failed');
});

app.listen(3000);`,
      hints: [
        'Error report: { requestId, path, method, status, message, userAgent, timestamp }',
        'Use: const report = { requestId: req.id, path: req.path, method: req.method, status: err.status || 500, message: err.message, userAgent: req.headers["user-agent"], timestamp: new Date().toISOString() }',
        'Mock send: console.log("SENDING TO", options.serviceUrl, JSON.stringify(report))',
        'Return Promise: return Promise.resolve() after logging'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

app.use((req, res, next) => {
  req.id = Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  next();
});

function monitorError(options) {
  return (err, req, res, next) => {
    const report = {
      requestId: req.id || 'unknown',
      path: req.path,
      method: req.method,
      status: err.status || 500,
      message: err.message,
      userAgent: req.headers['user-agent'] || 'none',
      timestamp: new Date().toISOString()
    };
    console.log('SENDING TO', options.serviceUrl, JSON.stringify(report));
    res.status(report.status).json({ error: report.message });
  };
}

const monitoring = monitorError({
  serviceUrl: 'https://monitoring.example.com/api/errors',
  apiKey: 'secret-key'
});

app.use(monitoring);

app.get('/users', (req, res) => {
  throw new Error('Database connection failed');
});

app.listen(3000);`,
      sandboxSetup: MOCK_EXPRESS_SETUP,
      testMode: 'sync',
      tests: [
        { description: 'monitorError factory returns a function', code: `if(typeof monitorError!=='function') throw new Error('monitorError must be a function'); const m=monitorError({serviceUrl:'http://x.com',apiKey:'k'}); if(typeof m!=='function') throw new Error('monitorError must return a function');` },
        { description: 'Error in route is caught by monitoring middleware', code: `const r=__request('GET','/users'); if(r.status!==500) throw new Error('expected 500 from error handler, got: '+r.status);` }
      ]
    },

    // ─── ex-16-6 ──── Graceful Shutdown Handler
    {
      id: 'ex-16-6', order: 6,
      title: 'Graceful Shutdown Handler',
      description: 'Handle SIGTERM/SIGINT signals gracefully: finish in-flight requests, close database connections, stop servers, exit cleanly.',
      instructions: `Build graceful shutdown handler:

1. Listen for SIGTERM and SIGINT signals
2. Set shutdownStarted = true flag
3. Log shutdown signal
4. Close HTTP server: server.close(callback)
5. Wait for in-flight requests to complete (timeout after 10s)
6. Close any database connections (mock: db.close())
7. Exit process with code 0 on success, 1 on failure
8. Use Promise.all for async cleanup

Pattern: Handle signals → Close server → Wait → Exit.`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

// TODO: Implement graceful shutdown
let shutdownStarted = false;

process.on('SIGTERM', () => {
  if (shutdownStarted) return;
  shutdownStarted = true;

  // Log shutdown signal
  // Close server with timeout
  // Close database connections
  // Exit process
});

process.on('SIGINT', () => {
  // Same as SIGTERM
});

app.get('/users', (req, res) => {
  res.json({ users: [] });
});

app.listen(3000, () => {
  console.log('Server listening on port 3000');
});`,
      hints: [
        'Signal handlers: process.on("SIGTERM", handler)',
        'Flag: if (shutdownStarted) return; shutdownStarted = true;',
        'Close server: server.close((err) => { if (err) throw err; process.exit(0); })',
        'Timeout: setTimeout(() => { if (shutdownStarted) process.exit(1); }, 10000)',
        'Log: console.log("Shutdown initiated...")',
        'Exit: process.exit(0) on success, process.exit(1) on failure'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

let shutdownStarted = false;

const handleShutdown = (signal) => {
  if (shutdownStarted) return;
  shutdownStarted = true;

  console.log('Shutdown initiated by ' + signal + '...');

  if (app.server && typeof app.server.close === 'function') {
    app.server.close((err) => {
      if (err) {
        console.error('Error closing server:', err);
        if (typeof process.exit === 'function') process.exit(1);
      } else {
        console.log('Server closed gracefully');
        if (typeof process.exit === 'function') process.exit(0);
      }
    });
  }
};

if (typeof process.on === 'function') {
  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

app.get('/users', (req, res) => {
  res.json({ users: [] });
});

app.listen(3000, () => {
  console.log('Server listening on port 3000');
});`,
      sandboxSetup: MOCK_EXPRESS_SETUP,
      testMode: 'sync',
      tests: [
        { description: 'shutdownStarted flag starts as false', code: `if(typeof shutdownStarted==='undefined') throw new Error('shutdownStarted must be defined'); if(shutdownStarted!==false) throw new Error('shutdownStarted must start as false, got: '+shutdownStarted);` },
        { description: 'GET /users returns 200 (app is running before shutdown)', code: `const r=__request('GET','/users'); if(r.status!==200) throw new Error('expected 200, got: '+r.status);` }
      ]
    }
  ]
};
