'use strict';
/**
 * Express Chapter 8 — Node.js Internals
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'express-ch8',
      title: 'Node.js Internals',
      description: 'Stop treating Node.js as a black box. This chapter cracks it open — async error handling, the event loop, streams, and module caching. These are the patterns that separate juniors who copy-paste from seniors who actually understand what\'s happening.',
      order: 8,
      exercises: [
        {
          id: 'ex-8-1', order: 1,
          title: 'asyncHandler Pattern',
          description: 'Async functions in Express routes are a silent killer. If an \`async\` handler throws, Express never catches it by default — your server just hangs on that request forever. The \`asyncHandler\` wrapper is a one-liner that fixes this for every async route you write.',
          instructions: `Write an \`asyncHandler\` wrapper function that:
1. Accepts a function \`fn\` (an async route handler)
2. Returns a new function \`(req, res, next)\`
3. Calls \`fn(req, res, next)\` wrapped in \`Promise.resolve()\` with \`.catch(next)\`

Then use it to create:
- \`GET /safe\` — an async handler that resolves to \`{ ok: true }\`
- \`GET /boom\` — an async handler that throws \`new Error('async boom')\`
- A standard Express error handler \`(err, req, res, next)\` that returns \`{ error: err.message }\` with status 500

**Why it matters:** Every real Express codebase has this or uses a library that does the same thing. Now you'll understand exactly how it works.`,
          initialCode: `const express = require('express');
const app = express();

// Write asyncHandler here
function asyncHandler(fn) {
  // return a middleware function that calls fn and catches errors
}

app.get('/safe', asyncHandler(async (req, res) => {
  // resolve with { ok: true }
}));

app.get('/boom', asyncHandler(async (req, res) => {
  // throw an error: 'async boom'
}));

// Error handler (4 params = error handler in Express)
app.use((err, req, res, next) => {
  // return { error: err.message } with status 500
});

app.listen(3000);`,
          hints: [
            'asyncHandler should return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)',
            'Promise.resolve() wraps both sync throws and async rejections',
            '.catch(next) forwards any error to Express\'s error handler pipeline',
            'The error handler has the signature (err, req, res, next) — 4 args is what tells Express it\'s an error handler'
          ],
          solution: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

app.get('/safe', asyncHandler(async (req, res) => {
  res.json({ ok: true });
}));

app.get('/boom', asyncHandler(async (req, res) => {
  throw new Error('async boom');
}));

app.use((err, req, res, next) => {
  res.status(500).json({ error: err.message });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /safe returns { ok: true }', code: `const r=await __requestAsync('GET','/safe'); if(!r.body||r.body.ok!==true) throw new Error('expected {ok:true}, got: '+JSON.stringify(r.body));` },
            { description: 'GET /boom returns 500 with error message', code: `const r=await __requestAsync('GET','/boom'); if(r.status!==500) throw new Error('status: '+r.status); if(!r.body||r.body.error!=='async boom') throw new Error('expected {error:"async boom"}, got: '+JSON.stringify(r.body));` },
            { description: 'asyncHandler is a function', code: `if(typeof asyncHandler!=='function') throw new Error('asyncHandler must be a function');` },
            { description: 'asyncHandler returns a function', code: `if(typeof asyncHandler(async()=>{})!=='function') throw new Error('asyncHandler must return a function');` }
          ]
        },
        {
          id: 'ex-8-2', order: 2,
          title: 'Promise Chaining & Error Recovery',
          description: 'You\'ll write async code every day. The difference between a junior who writes spaghetti callbacks and a senior who writes clean async pipelines is understanding how `.then()`, `.catch()`, and `.finally()` chain together. This is one of those patterns that once it clicks, you can\'t unsee it.',
          instructions: `Build an async data processing pipeline:

**\`processOrder(orderId)\`** — returns a Promise that:
1. If \`orderId\` is falsy, rejects with \`Error('orderId is required')\`
2. Resolves with \`{ orderId, status: 'fetched' }\`
3. Then chains: \`{ ...order, status: 'validated', amount: orderId * 10 }\`
4. Then chains: \`{ ...order, status: 'processed', tax: order.amount * 0.1 }\`

**\`safeProcessOrder(orderId)\`** — wraps \`processOrder\`, catches errors, returns:
- On success: \`{ ok: true, data: result }\`
- On error: \`{ ok: false, error: err.message }\`

**\`withCleanup(orderId, onDone)\`** — calls \`processOrder(orderId)\`, calls \`onDone()\` in a \`.finally()\` block regardless of success or failure, resolves/rejects normally.`,
          initialCode: `function processOrder(orderId) {
  // 1. reject if orderId is falsy
  // 2. resolve with { orderId, status: 'fetched' }
  // 3. .then: add status: 'validated', amount: orderId * 10
  // 4. .then: add status: 'processed', tax: amount * 0.1
}

function safeProcessOrder(orderId) {
  return processOrder(orderId)
    // .then success wrapper
    // .catch error wrapper
}

function withCleanup(orderId, onDone) {
  return processOrder(orderId)
    // .finally: call onDone()
}`,
          hints: [
            'Start with Promise.reject or Promise.resolve based on orderId',
            'Each .then returns a new object: .then(order => ({ ...order, status: \'validated\', amount: orderId * 10 }))',
            'safeProcessOrder: .then(data => ({ ok: true, data })).catch(err => ({ ok: false, error: err.message }))',
            'withCleanup: .finally(() => onDone()) — finally passes through the resolved/rejected value'
          ],
          solution: `function processOrder(orderId) {
  if (!orderId) return Promise.reject(new Error('orderId is required'));
  return Promise.resolve({ orderId, status: 'fetched' })
    .then(order => ({ ...order, status: 'validated', amount: orderId * 10 }))
    .then(order => ({ ...order, status: 'processed', tax: order.amount * 0.1 }));
}

function safeProcessOrder(orderId) {
  return processOrder(orderId)
    .then(data => ({ ok: true, data }))
    .catch(err => ({ ok: false, error: err.message }));
}

function withCleanup(orderId, onDone) {
  return processOrder(orderId).finally(() => onDone());
}`,
          testMode: 'async',
          tests: [
            { description: 'processOrder resolves with correct shape', code: `const r=await processOrder(5); if(r.orderId!==5||r.status!=='processed') throw new Error('got: '+JSON.stringify(r));` },
            { description: 'processOrder sets amount to orderId * 10', code: `const r=await processOrder(3); if(r.amount!==30) throw new Error('amount: '+r.amount);` },
            { description: 'processOrder sets tax to 10% of amount', code: `const r=await processOrder(4); if(r.tax!==4) throw new Error('tax: '+r.tax+' (expected 4)');` },
            { description: 'processOrder rejects when orderId is falsy', code: `try{await processOrder(0);}catch(e){if(e.message!=='orderId is required') throw new Error('msg: '+e.message); return;} throw new Error('should have rejected');` },
            { description: 'safeProcessOrder returns {ok:true} on success', code: `const r=await safeProcessOrder(2); if(!r.ok||!r.data) throw new Error('got: '+JSON.stringify(r));` },
            { description: 'safeProcessOrder returns {ok:false} on error', code: `const r=await safeProcessOrder(0); if(r.ok!==false||!r.error) throw new Error('got: '+JSON.stringify(r));` },
            { description: 'withCleanup calls onDone after resolution', code: `let called=false; await withCleanup(1, ()=>{ called=true; }); if(!called) throw new Error('onDone was not called');` },
            { description: 'withCleanup calls onDone even on rejection', code: `let called=false; try{await withCleanup(0, ()=>{ called=true; });}catch(e){} if(!called) throw new Error('onDone should be called on rejection too');` }
          ]
        },
        {
          id: 'ex-8-3', order: 3,
          title: 'Module Singleton Pattern',
          description: 'Node.js caches modules the first time they\'re required. That means if two files both \`require(\'./config\')\`, they get the exact same object. This is actually super useful — it\'s how you build shared state like database connections, config, or counters without passing them everywhere.',
          instructions: `Write a \`createCounter()\` factory function that demonstrates the singleton-by-module pattern:

1. \`createCounter(initialValue = 0)\` — returns an object with:
   - \`increment()\` — increments internal count by 1
   - \`decrement()\` — decrements internal count by 1
   - \`value()\` — returns current count
   - \`reset()\` — resets to the initial value

2. Write a \`createSharedRegistry()\` factory that returns an object with:
   - \`register(name, instance)\` — stores instance by name
   - \`get(name)\` — retrieves instance by name
   - \`list()\` — returns array of registered names

**Why it matters:** You'll use this pattern constantly for database pools, loggers, and config objects.`,
          initialCode: `// Create a counter with encapsulated state
function createCounter(initialValue = 0) {
  // use closure to hold state
  // return { increment, decrement, value, reset }
}

// Create a shared registry (like a mini service container)
function createSharedRegistry() {
  // return { register, get, list }
}`,
          hints: [
            'Use a closure variable (let count = initialValue) inside createCounter',
            'Each method closes over the same count variable — that\'s the encapsulation',
            'createSharedRegistry uses a Map or plain object to store instances',
            'list() should return Object.keys(store) or [...map.keys()]'
          ],
          solution: `function createCounter(initialValue = 0) {
  let count = initialValue;
  return {
    increment() { count++; },
    decrement() { count--; },
    value() { return count; },
    reset() { count = initialValue; }
  };
}

function createSharedRegistry() {
  const store = {};
  return {
    register(name, instance) { store[name] = instance; },
    get(name) { return store[name]; },
    list() { return Object.keys(store); }
  };
}`,
          testMode: 'sync',
          tests: [
            { description: 'Counter starts at 0', code: `const c = createCounter(); if(c.value()!==0) throw new Error('initial value should be 0, got: '+c.value());` },
            { description: 'increment() increases count', code: `const c = createCounter(10); c.increment(); c.increment(); if(c.value()!==12) throw new Error('expected 12, got: '+c.value());` },
            { description: 'decrement() decreases count', code: `const c = createCounter(5); c.decrement(); if(c.value()!==4) throw new Error('expected 4, got: '+c.value());` },
            { description: 'reset() restores initial value', code: `const c = createCounter(7); c.increment(); c.increment(); c.reset(); if(c.value()!==7) throw new Error('expected 7 after reset, got: '+c.value());` },
            { description: 'Registry register and get work', code: `const r = createSharedRegistry(); r.register('db', {connected:true}); const db = r.get('db'); if(!db||!db.connected) throw new Error('expected registered db');` },
            { description: 'Registry list() returns registered names', code: `const r = createSharedRegistry(); r.register('logger',{}); r.register('config',{}); const names = r.list(); if(!names.includes('logger')||!names.includes('config')) throw new Error('list: '+JSON.stringify(names));` }
          ]
        },
        {
          id: 'ex-8-4', order: 4,
          title: 'Express asyncHandler in a Real Route',
          description: 'Time to put it all together. Real APIs hit databases, call external APIs, parse files — all async operations that can throw. In this exercise you\'ll wire up asyncHandler across a mini API with three routes, including proper error forwarding to the error handler.',
          instructions: `Build a mini user lookup API:

1. Define \`asyncHandler\` as before: \`fn => (req, res, next) => Promise.resolve(fn(req,res,next)).catch(next)\`

2. Define an async \`findUser(id)\` function that:
   - Returns \`{ id, name: 'User ' + id }\` if id is 1–3
   - Throws an Error with message \`'User not found'\` otherwise

3. Routes (all wrapped in asyncHandler):
   - \`GET /users\` → returns \`[{id:1},{id:2},{id:3}]\`
   - \`GET /users/:id\` → calls findUser(parseInt(id)), returns the user
   - \`GET /users/:id/profile\` → resolves user, returns \`{ ...user, role: 'member' }\`

4. Error handler: returns \`{ error: err.message }\` with status 404 if message is 'User not found', otherwise 500`,
          initialCode: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  // return (req, res, next) => ...
}

async function findUser(id) {
  // return { id, name: 'User ' + id } for ids 1-3
  // throw Error('User not found') otherwise
}

app.get('/users', asyncHandler(async (req, res) => {
  // return array of 3 user stubs
}));

app.get('/users/:id', asyncHandler(async (req, res) => {
  // call findUser with parsed id
}));

app.get('/users/:id/profile', asyncHandler(async (req, res) => {
  // return user + role: 'member'
}));

app.use((err, req, res, next) => {
  // 404 for 'User not found', 500 otherwise
});

app.listen(3000);`,
          hints: [
            'asyncHandler: (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)',
            'parseInt(req.params.id) to convert the string param to a number',
            'findUser can use if(id < 1 || id > 3) throw new Error(\'User not found\')',
            'In error handler: err.message === \'User not found\' ? 404 : 500'
          ],
          solution: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

async function findUser(id) {
  if (id < 1 || id > 3) throw new Error('User not found');
  return { id, name: 'User ' + id };
}

app.get('/users', asyncHandler(async (req, res) => {
  res.json([{ id: 1 }, { id: 2 }, { id: 3 }]);
}));

app.get('/users/:id', asyncHandler(async (req, res) => {
  const user = await findUser(parseInt(req.params.id));
  res.json(user);
}));

app.get('/users/:id/profile', asyncHandler(async (req, res) => {
  const user = await findUser(parseInt(req.params.id));
  res.json({ ...user, role: 'member' });
}));

app.use((err, req, res, next) => {
  const status = err.message === 'User not found' ? 404 : 500;
  res.status(status).json({ error: err.message });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /users returns array of 3 items', code: `const r=await __requestAsync('GET','/users'); if(!Array.isArray(r.body)||r.body.length!==3) throw new Error('expected 3 users, got: '+JSON.stringify(r.body));` },
            { description: 'GET /users/1 returns user with name', code: `const r=await __requestAsync('GET','/users/1'); if(!r.body||r.body.id!==1||!r.body.name) throw new Error('expected user 1, got: '+JSON.stringify(r.body));` },
            { description: 'GET /users/99 returns 404', code: `const r=await __requestAsync('GET','/users/99'); if(r.status!==404) throw new Error('status: '+r.status); if(!r.body.error) throw new Error('no error field: '+JSON.stringify(r.body));` },
            { description: 'GET /users/2/profile returns role member', code: `const r=await __requestAsync('GET','/users/2/profile'); if(!r.body||r.body.role!=='member') throw new Error('expected role:member, got: '+JSON.stringify(r.body));` },
            { description: 'GET /users/99/profile returns 404', code: `const r=await __requestAsync('GET','/users/99/profile'); if(r.status!==404) throw new Error('status: '+r.status);` }
          ]
        }
      ]
    };
