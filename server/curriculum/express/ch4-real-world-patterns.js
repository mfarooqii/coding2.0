'use strict';
/**
 * Express Chapter 4 — Real-World Patterns
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'ex-ch-4', order: 4,
      title: 'Real-World Patterns',
      description: 'Senior developers know how to structure large applications, handle edge cases, and build maintainable codebases.',
      exercises: [
        {
          id: 'ex-4-1', order: 1,
          title: 'Router Organization & Versioning',
          description: 'The moment your app has more than ~10 routes, one giant file becomes a nightmare to navigate. Express Router lets you split routes into logical modules. And API versioning (\`/api/v1/...\`) is how you ship breaking changes without breaking existing clients. Both habits are expected at every real job.',
          instructions: `Organize routes using Express Router with API versioning:

1. Create a \`usersRouter\` with:
   - \`GET /\` → returns list of users \`[{ id:1, name:'Alice' }]\`
   - \`GET /:id\` → returns \`{ id, name: 'User '+id }\`
2. Create a \`productsRouter\` with:
   - \`GET /\` → returns \`[{ id:1, name:'Widget' }]\`
3. Mount both under \`/api/v1\` so the full paths are \`/api/v1/users\` and \`/api/v1/products\``,
          initialCode: `const express = require('express');
const app = express();

// Users router
const usersRouter = express.Router();
usersRouter.get('/', (req, res) => {
});
usersRouter.get('/:id', (req, res) => {
});

// Products router
const productsRouter = express.Router();
productsRouter.get('/', (req, res) => {
});

// Mount both under /api/v1
const v1Router = express.Router();
v1Router.use('/users', usersRouter);
v1Router.use('/products', productsRouter);

app.use('/api/v1', v1Router);
app.listen(3000);`,
          hints: [
            'const usersRouter = express.Router() creates a mini-app for user routes',
            'When the router is mounted at /users, its "/" route handles "/api/v1/users"',
            'v1Router.use("/users", usersRouter) mounts the users router under /users within v1',
            'app.use("/api/v1", v1Router) puts everything under /api/v1'
          ],
          solution: `const express = require('express');
const app = express();

const usersRouter = express.Router();
usersRouter.get('/', (req, res) => res.json([{ id: 1, name: 'Alice' }]));
usersRouter.get('/:id', (req, res) => res.json({ id: req.params.id, name: 'User ' + req.params.id }));

const productsRouter = express.Router();
productsRouter.get('/', (req, res) => res.json([{ id: 1, name: 'Widget' }]));

const v1Router = express.Router();
v1Router.use('/users', usersRouter);
v1Router.use('/products', productsRouter);

app.use('/api/v1', v1Router);
app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /api/v1/users returns user list', code: `const r=__request('GET','/api/v1/users'); if(!Array.isArray(r.body)||r.body.length===0) throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /api/v1/users/:id returns user', code: `const r=__request('GET','/api/v1/users/42'); if(!r.body||!r.body.id) throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /api/v1/products returns product list', code: `const r=__request('GET','/api/v1/products'); if(!Array.isArray(r.body)||r.body.length===0) throw new Error(JSON.stringify(r.body));` }
          ]
        },
        {
          id: 'ex-4-2', order: 2,
          title: 'Rate Limiting & Security Headers',
          description: 'Production APIs need rate limiting to prevent abuse and security headers to protect against common attacks.',
          instructions: `Build security middleware:

1. \`rateLimit(maxRequests, windowSec)\` – tracks requests per IP; returns 429 with \`{ error: "Too many requests", retryAfter: windowSec }\` when exceeded. Use \`req.ip || req.headers['x-forwarded-for'] || 'unknown'\` as the key.
2. \`securityHeaders\` – adds these headers: \`X-Content-Type-Options: nosniff\`, \`X-Frame-Options: DENY\`, \`X-XSS-Protection: 1; mode=block\`
3. Apply rateLimit(3, 60) and securityHeaders to a \`GET /api/data\` route`,
          initialCode: `const express = require('express');
const app = express();

function rateLimit(maxRequests, windowSec) {
  const store = {}; // { ip: { count, resetAt } }
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const now = Date.now();
    // Track and limit
  };
}

function securityHeaders(req, res, next) {
  // Add security headers using res.set()
  next();
}

app.use(securityHeaders);
app.get('/api/data', rateLimit(3, 60), (req, res) => {
  res.json({ data: 'secret info' });
});

app.listen(3000);`,
          hints: [
            'Store each IP\'s request count and window reset time: store[ip] = { count, resetAt }',
            'If now > resetAt, reset count to 0 and set new resetAt = now + windowSec*1000',
            'Increment count; if count > maxRequests, return res.status(429).json({...})',
            'res.set("X-Content-Type-Options", "nosniff") sets a header (or pass an object to set multiple at once)'
          ],
          solution: `const express = require('express');
const app = express();

function rateLimit(maxRequests, windowSec) {
  const store = {};
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const now = Date.now();
    if (!store[ip] || now > store[ip].resetAt) {
      store[ip] = { count: 0, resetAt: now + windowSec * 1000 };
    }
    store[ip].count++;
    if (store[ip].count > maxRequests) {
      return res.status(429).json({ error: 'Too many requests', retryAfter: windowSec });
    }
    next();
  };
}

function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('X-XSS-Protection', '1; mode=block');
  next();
}

app.use(securityHeaders);
app.get('/api/data', rateLimit(3, 60), (req, res) => res.json({ data: 'secret info' }));
app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /api/data succeeds within limit', code: `const r=__request('GET','/api/data'); if(r.status!==200) throw new Error('first request should succeed: '+r.status);` },
            { description: 'Rate limit kicks in after maxRequests', code: `let last; for(let i=0;i<5;i++) last=__request('GET','/api/data',{headers:{'x-forwarded-for':'10.0.0.1'}}); if(last.status!==429) throw new Error('should 429 after limit, got '+last.status);` }
          ]
        }
      ]
    };
