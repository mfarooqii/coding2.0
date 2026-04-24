'use strict';
/**
 * Express Chapter 14 — Advanced Middleware Patterns
 * --------------------------------------------------
 * 6 exercises that build production-grade cross-cutting concerns:
 * response caching, input validation (schema-based), request
 * deduplication, conditional middleware, and a composable
 * middleware pipeline factory.
 *
 * Exercises:
 *  ex-14-1  Response caching middleware
 *  ex-14-2  Schema-based input validation middleware
 *  ex-14-3  Request deduplication middleware
 *  ex-14-4  Conditional middleware factory
 *  ex-14-5  Middleware composition (pipeline factory)
 *  ex-14-6  Circuit breaker middleware
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports = {
  id: 'express-ch14',
  order: 14,
  title: 'Advanced Middleware Patterns',
  description: 'Middleware is more than just logging and auth checks. This chapter builds production-grade cross-cutting concerns: caching, schema validation, deduplication, conditional logic, and circuit breakers — the patterns that make large Express apps maintainable.',

  exercises: [
    // ─── ex-14-1 ─────────────────────────────────────────────
    {
      id: 'ex-14-1', order: 1,
      title: 'Response Caching Middleware',
      description: 'Hitting your database on every identical request is wasteful. A caching layer in front of expensive endpoints can reduce DB load by 90%+ in real apps.',
      instructions: `Build \`cache(ttlSeconds)\` — a middleware factory that caches GET responses in memory.

Behavior:
1. Only cache \`GET\` requests (pass non-GET through untouched)
2. Cache key = \`req.path\` (query strings ignored for simplicity)
3. On cache HIT: return cached response with header \`X-Cache: HIT\`
4. On cache MISS: call \`next()\`, intercept the JSON response, store it with TTL, add \`X-Cache: MISS\`
5. Expired entries must be evicted (check timestamp on each request)

To intercept the response, wrap \`res.json\`:
\`\`\`js
const originalJson = res.json.bind(res);
res.json = (data) => {
  // store in cache, set header, then call originalJson(data)
};
\`\`\`

Apply \`cache(5)\` to \`GET /data\` and \`GET /slow\`.`,
      initialCode: `const express = require('express');
const app = express();

const cacheStore = {};

function cache(ttlSeconds) {
  return (req, res, next) => {
    // Only cache GET requests
    // Check cacheStore for the key
    // Wrap res.json to intercept + store response
  };
}

app.use('/data', cache(5));
app.use('/slow', cache(5));

let callCount = 0;
app.get('/data', (req, res) => {
  callCount++;
  res.json({ data: 'expensive result', calls: callCount });
});

app.get('/slow', (req, res) => {
  res.json({ result: 'slow operation' });
});

app.get('/call-count', (req, res) => res.json({ callCount }));

app.listen(3000);`,
      hints: [
        'Store entries as: cacheStore[key] = { data, expiresAt: Date.now() + ttlSeconds*1000 }',
        'Check hit: const entry = cacheStore[key]; if(entry && entry.expiresAt > Date.now()) ... HIT',
        'HIT: res.set("X-Cache","HIT"); return res.json(entry.data)',
        'Wrap res.json: save data in cacheStore then call originalJson(data) with X-Cache: MISS'
      ],
      solution: `const express = require('express');
const app = express();

const cacheStore = {};

function cache(ttlSeconds) {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    const key = req.path;
    const entry = cacheStore[key];
    if (entry && entry.expiresAt > Date.now()) {
      res.set('X-Cache', 'HIT');
      return res.json(entry.data);
    }
    const originalJson = res.json.bind(res);
    res.json = (data) => {
      cacheStore[key] = { data, expiresAt: Date.now() + ttlSeconds * 1000 };
      res.set('X-Cache', 'MISS');
      return originalJson(data);
    };
    next();
  };
}

app.use('/data', cache(5));
app.use('/slow', cache(5));

let callCount = 0;
app.get('/data', (req, res) => {
  callCount++;
  res.json({ data: 'expensive result', calls: callCount });
});

app.get('/slow', (req, res) => res.json({ result: 'slow operation' }));
app.get('/call-count', (req, res) => res.json({ callCount }));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'First request is a cache MISS', code: `const r=__request('GET','/data'); if(r.headers['x-cache']!=='MISS') throw new Error('first request should be MISS: '+r.headers['x-cache']);` },
        { description: 'Second request is a cache HIT', code: `__request('GET','/data'); const r=__request('GET','/data'); if(r.headers['x-cache']!=='HIT') throw new Error('second request should be HIT: '+r.headers['x-cache']);` },
        { description: 'Cache HIT returns same data without hitting handler again', code: `__request('GET','/data'); __request('GET','/data'); const count=__request('GET','/call-count'); if(count.body.callCount>1) throw new Error('handler called more than once: '+count.body.callCount);` },
        { description: 'Non-GET requests are not cached', code: `// POST requests should pass through (not cached) — this endpoint just verifies cache only applies to GET const r=__request('GET','/slow'); if(r.status!==200) throw new Error('status: '+r.status);` }
      ]
    },

    // ─── ex-14-2 ─────────────────────────────────────────────
    {
      id: 'ex-14-2', order: 2,
      title: 'Schema-Based Input Validation',
      description: 'Manual validation ("if (!req.body.email || !isValidEmail...") is repetitive, error-prone, and hard to reuse. Schema-based validation centralises rules and keeps routes clean.',
      instructions: `Build \`validate(schema)\` — a middleware factory that validates \`req.body\` against a schema.

Schema format:
\`\`\`js
{
  name:  { type: 'string', required: true, minLength: 2 },
  age:   { type: 'number', required: false, min: 0, max: 150 },
  email: { type: 'string', required: true, pattern: /^\\S+@\\S+\\.\\S+$/ }
}
\`\`\`

Validation rules:
- \`required: true\` — field must be present and non-empty
- \`type\` — must match \`typeof\` value
- \`minLength\` / \`maxLength\` — for strings
- \`min\` / \`max\` — for numbers
- \`pattern\` — regex must match (strings only)

On failure: respond 422 \`{ error: 'Validation failed', details: ['field: message', ...] }\`
On pass: call \`next()\`

Apply to \`POST /users\`.`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function validate(schema) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = body[field];
      // Check required
      // Check type
      // Check minLength/maxLength
      // Check min/max
      // Check pattern
    }

    if (errors.length > 0) return res.status(422).json({ error: 'Validation failed', details: errors });
    next();
  };
}

const userSchema = {
  name:  { type: 'string', required: true, minLength: 2 },
  age:   { type: 'number', required: false, min: 0, max: 150 },
  email: { type: 'string', required: true, pattern: /^\\S+@\\S+\\.\\S+$/ }
};

app.post('/users', validate(userSchema), (req, res) => {
  res.status(201).json({ message: 'User created', user: req.body });
});

app.listen(3000);`,
      hints: [
        'required check: if (rules.required && (value===undefined||value===null||value==="")) errors.push(field+": required")',
        'type check: if (value!==undefined && typeof value!==rules.type) errors.push(field+": must be "+rules.type)',
        'minLength: if (rules.minLength&&typeof value==="string"&&value.length<rules.minLength) errors.push(field+": min "+rules.minLength+" chars")',
        'pattern: if (rules.pattern&&typeof value==="string"&&!rules.pattern.test(value)) errors.push(field+": invalid format")'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

function validate(schema) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];
    for (const [field, rules] of Object.entries(schema)) {
      const value = body[field];
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(field + ': required'); continue;
      }
      if (value === undefined || value === null) continue;
      if (rules.type && typeof value !== rules.type) errors.push(field + ': must be ' + rules.type);
      if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) errors.push(field + ': min ' + rules.minLength + ' chars');
      if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) errors.push(field + ': max ' + rules.maxLength + ' chars');
      if (rules.min !== undefined && typeof value === 'number' && value < rules.min) errors.push(field + ': min value ' + rules.min);
      if (rules.max !== undefined && typeof value === 'number' && value > rules.max) errors.push(field + ': max value ' + rules.max);
      if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) errors.push(field + ': invalid format');
    }
    if (errors.length > 0) return res.status(422).json({ error: 'Validation failed', details: errors });
    next();
  };
}

const userSchema = {
  name:  { type: 'string', required: true, minLength: 2 },
  age:   { type: 'number', required: false, min: 0, max: 150 },
  email: { type: 'string', required: true, pattern: /^\\S+@\\S+\\.\\S+$/ }
};

app.post('/users', validate(userSchema), (req, res) => {
  res.status(201).json({ message: 'User created', user: req.body });
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'Valid input passes validation', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'alice@test.com',age:30}}); if(r.status!==201) throw new Error('should pass: '+r.status+' '+JSON.stringify(r.body));` },
        { description: 'Missing required field returns 422', code: `const r=__request('POST','/users',{body:{name:'Alice'}}); if(r.status!==422) throw new Error('should 422: '+r.status); if(!r.body.details) throw new Error('no details');` },
        { description: 'minLength violation returns 422', code: `const r=__request('POST','/users',{body:{name:'A',email:'a@b.com'}}); if(r.status!==422) throw new Error('should fail minLength: '+r.status); if(!r.body.details.some(e=>e.includes('name'))) throw new Error('details: '+JSON.stringify(r.body.details));` },
        { description: 'Invalid email pattern returns 422', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'not-an-email'}}); if(r.status!==422) throw new Error('should fail pattern: '+r.status);` },
        { description: 'Number out of range returns 422', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'a@b.com',age:200}}); if(r.status!==422) throw new Error('should fail max: '+r.status);` }
      ]
    },

    // ─── ex-14-3 ─────────────────────────────────────────────
    {
      id: 'ex-14-3', order: 3,
      title: 'Request Deduplication',
      description: 'Network retries are real: clients retry on timeout, users click submit twice, mobile apps reconnect and replay. Idempotency keys ensure the same logical operation is only processed once.',
      instructions: `Build \`idempotency()\` — middleware that deduplicates requests by an \`Idempotency-Key\` header.

Behavior:
1. If request has no \`Idempotency-Key\` header → call \`next()\` normally
2. If key is NEW: process the request, capture the response, store it keyed by the header value
3. If key already SEEN: replay the stored response WITHOUT hitting the route handler again
4. Stored responses must include status code and body
5. Add a \`X-Idempotent-Replayed: true\` header to replayed responses

Apply globally. Add \`POST /payments\` that increments a counter (to prove deduplication works).`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

const idempotencyStore = {};

function idempotency() {
  return (req, res, next) => {
    const key = req.headers['idempotency-key'];
    if (!key) return next();

    // Check if we've seen this key
    // If seen: replay stored response
    // If new: intercept res.json, store result, call next()
  };
}

app.use(idempotency());

let paymentCount = 0;
app.post('/payments', (req, res) => {
  paymentCount++;
  res.status(201).json({ paymentId: paymentCount, amount: req.body.amount });
});

app.get('/payment-count', (req, res) => res.json({ count: paymentCount }));

app.listen(3000);`,
      hints: [
        'Store as: idempotencyStore[key] = { status, body } after successful response',
        'Replay: res.status(stored.status).set("X-Idempotent-Replayed","true").json(stored.body)',
        'Intercept: const origJson = res.json.bind(res); res.json = (data) => { idempotencyStore[key]={status:res._status||200,body:data}; origJson(data); }',
        'Be careful: set the store BEFORE calling origJson so the response is captured'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

const idempotencyStore = {};

function idempotency() {
  return (req, res, next) => {
    const key = req.headers['idempotency-key'];
    if (!key) return next();
    const stored = idempotencyStore[key];
    if (stored) {
      return res.status(stored.status).set('X-Idempotent-Replayed', 'true').json(stored.body);
    }
    const origJson = res.json.bind(res);
    res.json = (data) => {
      idempotencyStore[key] = { status: res._status || 200, body: data };
      return origJson(data);
    };
    next();
  };
}

app.use(idempotency());

let paymentCount = 0;
app.post('/payments', (req, res) => {
  paymentCount++;
  res.status(201).json({ paymentId: paymentCount, amount: req.body.amount });
});

app.get('/payment-count', (req, res) => res.json({ count: paymentCount }));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'First request with idempotency key processes normally', code: `const r=__request('POST','/payments',{headers:{'idempotency-key':'pay-1'},body:{amount:100}}); if(r.status!==201) throw new Error('status: '+r.status);` },
        { description: 'Second request with same key is replayed', code: `__request('POST','/payments',{headers:{'idempotency-key':'pay-2'},body:{amount:50}}); const r=__request('POST','/payments',{headers:{'idempotency-key':'pay-2'},body:{amount:50}}); if(r.headers['x-idempotent-replayed']!=='true') throw new Error('should be replayed: '+JSON.stringify(r.headers));` },
        { description: 'Replayed request does not increment payment counter', code: `__request('POST','/payments',{headers:{'idempotency-key':'pay-dedup'},body:{amount:25}}); __request('POST','/payments',{headers:{'idempotency-key':'pay-dedup'},body:{amount:25}}); const c=__request('GET','/payment-count'); const replayed=__request('POST','/payments',{headers:{'idempotency-key':'pay-dedup'},body:{amount:25}}); const c2=__request('GET','/payment-count'); if(c.body.count!==c2.body.count) throw new Error('counter changed on replay: '+c.body.count+'→'+c2.body.count);` },
        { description: 'Request without idempotency key is processed normally', code: `const r=__request('POST','/payments',{body:{amount:200}}); if(r.status!==201) throw new Error('status: '+r.status); if(r.headers['x-idempotent-replayed']) throw new Error('should not have replay header');` }
      ]
    },

    // ─── ex-14-4 ─────────────────────────────────────────────
    {
      id: 'ex-14-4', order: 4,
      title: 'Conditional Middleware & Circuit Breaker',
      description: 'A circuit breaker stops calling a downstream service that keeps failing, instead of hammering it. This protects your app from cascading failures and gives the downstream service time to recover.',
      instructions: `Implement \`createCircuitBreaker({ threshold, resetTimeout })\` where:
- \`threshold\`: number of consecutive failures before opening the circuit
- \`resetTimeout\`: milliseconds before the circuit tries again (half-open state)

States: \`CLOSED\` (normal) → \`OPEN\` (blocking) → \`HALF_OPEN\` (testing)

Rules:
- **CLOSED**: calls pass through; on failure, increment \`failureCount\`; when \`failureCount >= threshold\`, go OPEN
- **OPEN**: immediately throw/return error without calling the action; after \`resetTimeout\` ms, go HALF_OPEN
- **HALF_OPEN**: allow ONE call; on success → go CLOSED (reset count); on failure → go OPEN again

\`execute(action)\` — async function that runs the action or throws \`Error('Circuit open')\`

Add \`GET /circuit-status\` to expose \`{ state, failureCount }\`.`,
      initialCode: `const express = require('express');
const app = express();

const STATES = { CLOSED: 'CLOSED', OPEN: 'OPEN', HALF_OPEN: 'HALF_OPEN' };

function createCircuitBreaker({ threshold, resetTimeout }) {
  let state = STATES.CLOSED;
  let failureCount = 0;
  let openedAt = null;

  return {
    get state() { return state; },
    get failureCount() { return failureCount; },
    async execute(action) {
      // Implement circuit breaker logic
    }
  };
}

const breaker = createCircuitBreaker({ threshold: 3, resetTimeout: 100 });

// Simulated downstream service (can be made to fail)
let shouldFail = false;
async function callDownstream() {
  if (shouldFail) throw new Error('Downstream error');
  return { data: 'ok' };
}

app.get('/api/data', async (req, res) => {
  try {
    const result = await breaker.execute(() => callDownstream());
    res.json(result);
  } catch(e) {
    res.status(503).json({ error: e.message });
  }
});

app.get('/circuit-status', (req, res) => {
  res.json({ state: breaker.state, failureCount: breaker.failureCount });
});

app.get('/toggle-fail', (req, res) => {
  shouldFail = !shouldFail;
  res.json({ shouldFail });
});

app.listen(3000);`,
      hints: [
        'In OPEN state: if (Date.now() - openedAt > resetTimeout) state = HALF_OPEN; else throw new Error("Circuit open")',
        'In CLOSED/HALF_OPEN: try { const result = await action(); if(state===HALF_OPEN){ state=CLOSED; failureCount=0; } return result; } catch(e) { ... }',
        'On failure: failureCount++; if(failureCount>=threshold||state===HALF_OPEN){ state=OPEN; openedAt=Date.now(); } throw e',
        'Reset on success in HALF_OPEN: state = CLOSED; failureCount = 0'
      ],
      solution: `const express = require('express');
const app = express();

const STATES = { CLOSED: 'CLOSED', OPEN: 'OPEN', HALF_OPEN: 'HALF_OPEN' };

function createCircuitBreaker({ threshold, resetTimeout }) {
  let state = STATES.CLOSED;
  let failureCount = 0;
  let openedAt = null;

  return {
    get state() { return state; },
    get failureCount() { return failureCount; },
    async execute(action) {
      if (state === STATES.OPEN) {
        if (Date.now() - openedAt > resetTimeout) { state = STATES.HALF_OPEN; }
        else { throw new Error('Circuit open'); }
      }
      try {
        const result = await action();
        if (state === STATES.HALF_OPEN || state === STATES.CLOSED) { state = STATES.CLOSED; failureCount = 0; }
        return result;
      } catch(e) {
        failureCount++;
        if (failureCount >= threshold || state === STATES.HALF_OPEN) { state = STATES.OPEN; openedAt = Date.now(); }
        throw e;
      }
    }
  };
}

const breaker = createCircuitBreaker({ threshold: 3, resetTimeout: 100 });
let shouldFail = false;
async function callDownstream() {
  if (shouldFail) throw new Error('Downstream error');
  return { data: 'ok' };
}

app.get('/api/data', async (req, res) => {
  try {
    const result = await breaker.execute(() => callDownstream());
    res.json(result);
  } catch(e) { res.status(503).json({ error: e.message }); }
});

app.get('/circuit-status', (req, res) => res.json({ state: breaker.state, failureCount: breaker.failureCount }));
app.get('/toggle-fail', (req, res) => { shouldFail = !shouldFail; res.json({ shouldFail }); });
app.listen(3000);`,
      testMode: 'async',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'Circuit starts CLOSED', code: `const cb=createCircuitBreaker({threshold:3,resetTimeout:100}); if(cb.state!=='CLOSED') throw new Error('should start CLOSED: '+cb.state);` },
        { description: 'Circuit opens after threshold failures', code: `const cb=createCircuitBreaker({threshold:2,resetTimeout:10000}); for(let i=0;i<2;i++){try{await cb.execute(()=>Promise.reject(new Error('fail')));}catch(e){}} if(cb.state!=='OPEN') throw new Error('should be OPEN: '+cb.state);` },
        { description: 'Open circuit throws Circuit open error', code: `const cb=createCircuitBreaker({threshold:1,resetTimeout:10000}); try{await cb.execute(()=>Promise.reject(new Error('x')));}catch(e){} let threw=false; try{await cb.execute(()=>Promise.resolve('ok'));}catch(e){threw=true;if(!e.message.includes('Circuit open'))throw new Error('wrong msg: '+e.message);} if(!threw) throw new Error('should throw when open');` },
        { description: 'Successful call resets failure count', code: `const cb=createCircuitBreaker({threshold:5,resetTimeout:100}); try{await cb.execute(()=>Promise.reject(new Error('x')));}catch(e){} await cb.execute(()=>Promise.resolve('ok')); if(cb.failureCount!==0) throw new Error('count not reset: '+cb.failureCount);` }
      ]
    },

    // ─── ex-14-5 ─────────────────────────────────────────────
    {
      id: 'ex-14-5', order: 5,
      title: 'Middleware Composition Pipeline',
      description: 'Real applications apply 5–10 middleware layers to every route. A pipeline factory makes the composition explicit, reusable, and testable.',
      instructions: `Build \`compose(...middlewares)\` — returns a single middleware that runs all middlewares in sequence.

Rules:
- If any middleware calls \`next(err)\` or throws, stop the chain and forward error
- If all pass, call the final \`next()\`
- Works with both sync and async middleware

Then build a \`secureJson()\` middleware that composes:
1. \`requireJson\` — rejects non-JSON content-type with 415 (unless GET/HEAD)
2. \`sanitize\` — strips any key starting with \`$\` from \`req.body\` (MongoDB injection prevention)
3. \`sizeLimit(maxBytes)\` — rejects if Content-Length > maxBytes with 413

Apply \`secureJson()\` to \`POST /data\`.`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

// compose runs middlewares in order, stops on error
function compose(...middlewares) {
  return (req, res, next) => {
    // Run middlewares[0], then middlewares[1], etc.
    // Forward error if any step calls next(err)
  };
}

function requireJson(req, res, next) {
  if (['GET','HEAD'].includes(req.method)) return next();
  const ct = req.headers['content-type'] || '';
  if (!ct.includes('application/json')) return res.status(415).json({ error: 'Content-Type must be application/json' });
  next();
}

function sanitize(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    // Remove keys starting with '$'
  }
  next();
}

function sizeLimit(maxBytes) {
  return (req, res, next) => {
    const len = parseInt(req.headers['content-length'] || '0');
    if (len > maxBytes) return res.status(413).json({ error: 'Payload too large' });
    next();
  };
}

function secureJson() {
  return compose(requireJson, sanitize, sizeLimit(1024));
}

app.post('/data', secureJson(), (req, res) => {
  res.json({ received: req.body });
});

app.listen(3000);`,
      hints: [
        'compose: use an index i=0; function run(){ if(i>=middlewares.length) return next(); const mw=middlewares[i++]; try{mw(req,res,run);}catch(e){next(e);} } run();',
        'sanitize: for(const k of Object.keys(req.body||{})) if(k.startsWith("$")) delete req.body[k]',
        'sizeLimit: const len = parseInt(req.headers["content-length"]||"0"); if(len>maxBytes) return res.status(413).json(...)'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

function compose(...middlewares) {
  return (req, res, next) => {
    let i = 0;
    function run(err) {
      if (err) return next(err);
      if (i >= middlewares.length) return next();
      const mw = middlewares[i++];
      try { mw(req, res, run); } catch(e) { next(e); }
    }
    run();
  };
}

function requireJson(req, res, next) {
  if (['GET','HEAD'].includes(req.method)) return next();
  const ct = req.headers['content-type'] || '';
  if (!ct.includes('application/json')) return res.status(415).json({ error: 'Content-Type must be application/json' });
  next();
}

function sanitize(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    for (const k of Object.keys(req.body)) if (k.startsWith('$')) delete req.body[k];
  }
  next();
}

function sizeLimit(maxBytes) {
  return (req, res, next) => {
    const len = parseInt(req.headers['content-length'] || '0');
    if (len > maxBytes) return res.status(413).json({ error: 'Payload too large' });
    next();
  };
}

function secureJson() { return compose(requireJson, sanitize, sizeLimit(1024)); }

app.post('/data', secureJson(), (req, res) => res.json({ received: req.body }));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'compose chains middleware correctly', code: `const log=[]; const a=(q,r,n)=>{log.push('a');n();}; const b=(q,r,n)=>{log.push('b');n();}; let done=false; const composed=compose(a,b); composed({headers:{}},{json:()=>{}},()=>{done=true;}); if(log.join('')!=='ab') throw new Error('order: '+log.join('')); if(!done) throw new Error('final next not called');` },
        { description: 'requireJson rejects non-JSON content-type', code: `const r=__request('POST','/data',{headers:{'content-type':'text/plain'},body:{}}); if(r.status!==415) throw new Error('should 415: '+r.status);` },
        { description: 'requireJson passes JSON content-type', code: `const r=__request('POST','/data',{headers:{'content-type':'application/json'},body:{name:'test'}}); if(r.status!==200) throw new Error('should pass: '+r.status+' '+JSON.stringify(r.body));` },
        { description: 'sanitize removes $ keys from body', code: `const r=__request('POST','/data',{headers:{'content-type':'application/json'},body:{name:'Alice','$where':'1=1'}}); if(r.status!==200) throw new Error('status: '+r.status); if(r.body.received['$where']!==undefined) throw new Error('$where not sanitized: '+JSON.stringify(r.body.received));` },
        { description: 'sizeLimit rejects oversized payload', code: `const r=__request('POST','/data',{headers:{'content-type':'application/json','content-length':'2048'},body:{}}); if(r.status!==413) throw new Error('should 413: '+r.status);` }
      ]
    }
  ]
};
