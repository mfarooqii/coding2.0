'use strict';
/**
 * Express Chapter 11 — Testing & Debugging
 * -----------------------------------------
 * 5 exercises teaching students how to think about testability, write
 * deterministic tests, mock dependencies, and debug async failures.
 *
 * Exercises:
 *  ex-11-1  Pure-logic unit tests (no Express involved)
 *  ex-11-2  Integration test an Express endpoint with __request
 *  ex-11-3  Dependency injection for testability
 *  ex-11-4  Test-first development (TDD mini cycle)
 *  ex-11-5  Debugging async errors & stack traces
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports = {
  id: 'express-ch11',
  order: 11,
  title: 'Testing & Debugging',
  description: 'Senior devs spend more time testing and debugging than writing new code. This chapter teaches you to think testable-first, write meaningful assertions, inject dependencies, and track down async failures before they hit production.',

  exercises: [
    // ─── ex-11-1 ─────────────────────────────────────────────
    {
      id: 'ex-11-1', order: 1,
      title: 'Unit Testing Pure Functions',
      description: 'Good unit tests have one job: prove the function does what it promises. Before adding a framework, master the pattern: arrange, act, assert.',
      instructions: `Write a \`runTests(suite)\` mini test runner and a set of tests for a \`Cart\` module.

**\`Cart\`** must implement:
- \`add(item)\` — adds \`{ name, price, qty }\` (qty defaults to 1)
- \`remove(name)\` — removes item by name
- \`total()\` — returns sum of (price × qty)
- \`count()\` — returns total number of individual items (sum of qtys)

**\`runTests(suite)\`** accepts \`{ name, tests: [{ description, fn }] }\` and:
- Runs every \`fn()\`; if it throws, the test fails
- Returns \`{ passed: number, failed: number, errors: string[] }\`

Write at least 4 tests covering: add, total, remove, and count.`,
      initialCode: `// ── Cart module ──────────────────────────────────────────
function createCart() {
  const items = [];
  return {
    add(item) {
      // add { name, price, qty: item.qty || 1 }
    },
    remove(name) {
      // remove item by name
    },
    total() {
      // sum of price * qty
    },
    count() {
      // sum of all qtys
    }
  };
}

// ── Test runner ───────────────────────────────────────────
function runTests(suite) {
  // run each test, collect passed/failed/errors
}

// ── Tests ─────────────────────────────────────────────────
const cartSuite = {
  name: 'Cart',
  tests: [
    { description: 'add and total', fn: () => {
      const cart = createCart();
      // your assertions here using throw
    }},
    // add more tests...
  ]
};`,
      hints: [
        'createCart: store items as array; add pushes { name, price, qty: item.qty||1 }',
        'total(): items.reduce((sum, i) => sum + i.price * i.qty, 0)',
        'runTests: wrap each fn() in try/catch; push e.message to errors on failure',
        'Write a test for remove: add an item, remove it, assert total() === 0'
      ],
      solution: `function createCart() {
  const items = [];
  return {
    add(item) { items.push({ name: item.name, price: item.price, qty: item.qty || 1 }); },
    remove(name) { const i = items.findIndex(x => x.name === name); if (i !== -1) items.splice(i, 1); },
    total() { return items.reduce((s, i) => s + i.price * i.qty, 0); },
    count() { return items.reduce((s, i) => s + i.qty, 0); }
  };
}

function runTests(suite) {
  let passed = 0, failed = 0;
  const errors = [];
  for (const t of suite.tests) {
    try { t.fn(); passed++; }
    catch(e) { failed++; errors.push(t.description + ': ' + e.message); }
  }
  return { passed, failed, errors };
}

const cartSuite = {
  name: 'Cart',
  tests: [
    { description: 'add and total', fn: () => {
      const c = createCart();
      c.add({ name: 'Apple', price: 1.5 });
      c.add({ name: 'Bread', price: 2.0 });
      if (c.total() !== 3.5) throw new Error('total: ' + c.total());
    }},
    { description: 'qty multiplied in total', fn: () => {
      const c = createCart();
      c.add({ name: 'Milk', price: 1.0, qty: 3 });
      if (c.total() !== 3.0) throw new Error('total with qty: ' + c.total());
    }},
    { description: 'remove works', fn: () => {
      const c = createCart();
      c.add({ name: 'Egg', price: 0.5 });
      c.remove('Egg');
      if (c.total() !== 0) throw new Error('total after remove: ' + c.total());
    }},
    { description: 'count sums qtys', fn: () => {
      const c = createCart();
      c.add({ name: 'A', price: 1, qty: 2 });
      c.add({ name: 'B', price: 1 });
      if (c.count() !== 3) throw new Error('count: ' + c.count());
    }}
  ]
};`,
      testMode: 'sync',
      tests: [
        { description: 'createCart().total() starts at 0', code: `const c = createCart(); if(c.total()!==0) throw new Error('empty cart total: '+c.total());` },
        { description: 'add and total work', code: `const c=createCart(); c.add({name:'A',price:5}); c.add({name:'B',price:3,qty:2}); if(c.total()!==11) throw new Error('total: '+c.total());` },
        { description: 'remove decreases total', code: `const c=createCart(); c.add({name:'X',price:10}); c.remove('X'); if(c.total()!==0) throw new Error('total after remove: '+c.total());` },
        { description: 'count returns total items', code: `const c=createCart(); c.add({name:'A',price:1,qty:3}); c.add({name:'B',price:1}); if(c.count()!==4) throw new Error('count: '+c.count());` },
        { description: 'runTests returns correct passed/failed counts', code: `const s={name:'t',tests:[{description:'ok',fn:()=>{}},{description:'fail',fn:()=>{throw new Error('x');}}]}; const r=runTests(s); if(r.passed!==1||r.failed!==1) throw new Error(JSON.stringify(r));` }
      ]
    },

    // ─── ex-11-2 ─────────────────────────────────────────────
    {
      id: 'ex-11-2', order: 2,
      title: 'Integration Testing Express Routes',
      description: 'Unit tests cover logic in isolation. Integration tests verify that your routes, middleware, and response shaping work together correctly. Build a fully testable API and write integration tests that prove each layer works.',
      instructions: `Build a \`/users\` API with integration tests using the \`__request\` helper.

**API:**
1. \`GET /users\` — returns \`[{ id:1, name:'Alice' }, { id:2, name:'Bob' }]\`
2. \`POST /users\` — creates user; requires \`{ name }\`; returns 201 + \`{ id, name }\`; returns 400 if name missing
3. \`GET /users/:id\` — returns user or 404 \`{ error: 'User not found' }\`

**Write integration test functions** (not just the API):
- \`testGetAllUsers()\` — asserts GET /users returns 200 + array
- \`testCreateUser()\` — asserts POST /users with name returns 201
- \`testCreateUserValidation()\` — asserts POST /users without name returns 400
- \`testGetByIdNotFound()\` — asserts GET /users/999 returns 404`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

const users = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }];
let nextId = 3;

app.get('/users', (req, res) => {
  // return users array
});

app.post('/users', (req, res) => {
  // validate name, create user, return 201
});

app.get('/users/:id', (req, res) => {
  // find user by id, 404 if not found
});

app.listen(3000);

// ── Integration tests ─────────────────────────────────────
function testGetAllUsers() {
  // use __request('GET', '/users') and assert
}

function testCreateUser() {}
function testCreateUserValidation() {}
function testGetByIdNotFound() {}`,
      hints: [
        'POST /users: const {name} = req.body; if(!name) return res.status(400).json({error:"name required"})',
        'GET /users/:id: find by parseInt(req.params.id); if not found, res.status(404).json({error:"User not found"})',
        'testGetAllUsers: const r=__request("GET","/users"); if(r.status!==200) throw new Error(r.status); if(!Array.isArray(r.body)) throw new Error("not array")',
        'testCreateUser: const r=__request("POST","/users",{body:{name:"Charlie"}}); if(r.status!==201) throw new Error(r.status)'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

const users = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }];
let nextId = 3;

app.get('/users', (req, res) => res.json(users));

app.post('/users', (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const user = { id: nextId++, name };
  users.push(user);
  res.status(201).json(user);
});

app.get('/users/:id', (req, res) => {
  const user = users.find(u => u.id === parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.listen(3000);

function testGetAllUsers() {
  const r = __request('GET', '/users');
  if (r.status !== 200) throw new Error('status: ' + r.status);
  if (!Array.isArray(r.body)) throw new Error('expected array');
}

function testCreateUser() {
  const r = __request('POST', '/users', { body: { name: 'Charlie' } });
  if (r.status !== 201) throw new Error('status: ' + r.status);
  if (!r.body.id || !r.body.name) throw new Error('missing id/name: ' + JSON.stringify(r.body));
}

function testCreateUserValidation() {
  const r = __request('POST', '/users', { body: {} });
  if (r.status !== 400) throw new Error('should be 400: ' + r.status);
}

function testGetByIdNotFound() {
  const r = __request('GET', '/users/999');
  if (r.status !== 404) throw new Error('should be 404: ' + r.status);
  if (!r.body.error) throw new Error('missing error field');
}`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'GET /users returns 200 + array', code: `const r=__request('GET','/users'); if(r.status!==200) throw new Error('status: '+r.status); if(!Array.isArray(r.body)) throw new Error('not array: '+JSON.stringify(r.body));` },
        { description: 'POST /users creates user with 201', code: `const r=__request('POST','/users',{body:{name:'Test'}}); if(r.status!==201) throw new Error('status: '+r.status); if(!r.body.id) throw new Error('no id: '+JSON.stringify(r.body));` },
        { description: 'POST /users returns 400 when name missing', code: `const r=__request('POST','/users',{body:{}}); if(r.status!==400) throw new Error('status: '+r.status);` },
        { description: 'GET /users/:id returns 404 for unknown id', code: `const r=__request('GET','/users/999'); if(r.status!==404) throw new Error('status: '+r.status);` },
        { description: 'testGetAllUsers, testCreateUser, testCreateUserValidation, testGetByIdNotFound all pass', code: `testGetAllUsers(); testCreateUser(); testCreateUserValidation(); testGetByIdNotFound();` }
      ]
    },

    // ─── ex-11-3 ─────────────────────────────────────────────
    {
      id: 'ex-11-3', order: 3,
      title: 'Dependency Injection for Testability',
      description: 'Code that hard-codes its dependencies (new Database(), sendEmail()) is impossible to test cleanly. Dependency injection is the pattern that makes your code testable without mocking the universe.',
      instructions: `Refactor a user service to use dependency injection.

**Define these interfaces:**
1. \`createUserService({ db, emailer })\` — factory that accepts a \`db\` and \`emailer\` dependency
   - \`db\` has: \`findByEmail(email)\`, \`create(data)\`
   - \`emailer\` has: \`send({ to, subject, body })\`

2. The service's \`register({ name, email, password })\` method must:
   - Check \`db.findByEmail(email)\`; throw \`Error('Email already taken')\` if found
   - Call \`db.create({ name, email, password })\` → returns \`{ id, name, email }\`
   - Call \`emailer.send({ to: email, subject: 'Welcome!', body: 'Welcome to our platform' })\`
   - Return the created user

3. Write a test \`testRegistration()\` using **fake (stub) implementations** of \`db\` and \`emailer\`
   that proves the happy path works AND the duplicate email path throws.`,
      initialCode: `// Service factory — accepts db and emailer as dependencies
function createUserService({ db, emailer }) {
  return {
    async register({ name, email, password }) {
      // 1. check for existing user
      // 2. create user
      // 3. send welcome email
      // 4. return created user
    }
  };
}

// ── Test using fake dependencies ──────────────────────────
async function testRegistration() {
  // Create fake db and emailer stubs
  const fakeDb = {
    findByEmail: (email) => { /* return null for 'new@test.com', { id:1 } for existing */ },
    create: (data) => { /* return { id: 99, ...data } */ }
  };
  const fakeEmailer = {
    send: (opts) => { /* just record the call */ }
  };

  // Test happy path
  // Test duplicate email throws
}`,
      hints: [
        'fakeDb.findByEmail: return email === "existing@test.com" ? { id: 1 } : null',
        'fakeDb.create: return Promise.resolve({ id: 99, name: data.name, email: data.email })',
        'fakeEmailer.send: just a stub — no-op or record calls',
        'For the duplicate test: try { await svc.register({name:"x",email:"existing@test.com",password:"p"}); throw new Error("should have thrown"); } catch(e) { if(!e.message.includes("taken")) throw e; }'
      ],
      solution: `function createUserService({ db, emailer }) {
  return {
    async register({ name, email, password }) {
      const existing = await Promise.resolve(db.findByEmail(email));
      if (existing) throw new Error('Email already taken');
      const user = await Promise.resolve(db.create({ name, email, password }));
      await Promise.resolve(emailer.send({ to: email, subject: 'Welcome!', body: 'Welcome to our platform' }));
      return user;
    }
  };
}

async function testRegistration() {
  const fakeDb = {
    findByEmail: (email) => email === 'existing@test.com' ? { id: 1 } : null,
    create: (data) => ({ id: 99, name: data.name, email: data.email })
  };
  const fakeEmailer = { send: () => {} };

  const svc = createUserService({ db: fakeDb, emailer: fakeEmailer });

  // Happy path
  const user = await svc.register({ name: 'Alice', email: 'alice@test.com', password: 'pass' });
  if (!user.id) throw new Error('no id on created user');

  // Duplicate email
  try {
    await svc.register({ name: 'X', email: 'existing@test.com', password: 'p' });
    throw new Error('should have thrown for duplicate email');
  } catch(e) {
    if (!e.message.includes('taken')) throw e;
  }
}`,
      testMode: 'async',
      tests: [
        { description: 'createUserService returns an object with register method', code: `const svc=createUserService({db:{findByEmail:()=>null,create:(d)=>({id:1,...d})},emailer:{send:()=>{}}}); if(typeof svc.register!=='function') throw new Error('register should be a function');` },
        { description: 'register returns created user on happy path', code: `const svc=createUserService({db:{findByEmail:()=>null,create:(d)=>({id:99,name:d.name,email:d.email})},emailer:{send:()=>{}}}); const u=await svc.register({name:'Alice',email:'a@test.com',password:'p'}); if(!u.id||!u.name) throw new Error(JSON.stringify(u));` },
        { description: 'register throws when email already taken', code: `const svc=createUserService({db:{findByEmail:()=>({id:1}),create:(d)=>d},emailer:{send:()=>{}}}); let threw=false; try{await svc.register({name:'x',email:'x@x.com',password:'p'});}catch(e){threw=true;if(!e.message.includes('taken'))throw new Error('wrong error: '+e.message);} if(!threw) throw new Error('should have thrown');` },
        { description: 'emailer.send is called with correct args', code: `let emailSent=null; const svc=createUserService({db:{findByEmail:()=>null,create:(d)=>({id:1,...d})},emailer:{send:(o)=>{emailSent=o;}}}); await svc.register({name:'Bob',email:'bob@test.com',password:'p'}); if(!emailSent||emailSent.to!=='bob@test.com') throw new Error('emailer not called: '+JSON.stringify(emailSent));` },
        { description: 'testRegistration() passes without throwing', code: `await testRegistration();` }
      ]
    },

    // ─── ex-11-4 ─────────────────────────────────────────────
    {
      id: 'ex-11-4', order: 4,
      title: 'Test-Driven Development (Red → Green → Refactor)',
      description: 'TDD reverses the usual order: write failing tests FIRST, then write just enough code to make them pass, then refactor. This produces cleaner interfaces because you design the API from the consumer\'s perspective.',
      instructions: `The tests already exist. Your job is to write the implementation that makes them all pass.

**Implement \`validatePassword(password)\`** — returns an object:
\`{ valid: boolean, errors: string[] }\`

Rules (in order):
1. At least 8 characters → error: \`"at least 8 characters"\`
2. At least one uppercase letter → error: \`"at least one uppercase letter"\`
3. At least one digit → error: \`"at least one digit"\`
4. At least one special character (\`!@#$%^&*\`) → error: \`"at least one special character"\`
5. If all rules pass: \`{ valid: true, errors: [] }\`
6. If any fail: \`{ valid: false, errors: [...failedRules] }\`

The tests are already written — just implement the function to make them pass.`,
      initialCode: `// Implement this function so all tests below pass
function validatePassword(password) {
  // Return { valid: boolean, errors: string[] }
}

// ── Tests are written for you (Red → make them Green) ─────
// Run the exercise to see which tests pass/fail.`,
      hints: [
        'Check length: if (password.length < 8) errors.push("at least 8 characters")',
        'Check uppercase: if (!/[A-Z]/.test(password)) errors.push("at least one uppercase letter")',
        'Check digit: if (!/\\d/.test(password)) errors.push("at least one digit")',
        'Check special: if (!/[!@#$%^&*]/.test(password)) errors.push("at least one special character")',
        'Return { valid: errors.length === 0, errors }'
      ],
      solution: `function validatePassword(password) {
  const errors = [];
  if (!password || password.length < 8) errors.push('at least 8 characters');
  if (!/[A-Z]/.test(password || '')) errors.push('at least one uppercase letter');
  if (!/[0-9]/.test(password || '')) errors.push('at least one digit');
  if (!/[!@#$%^&*]/.test(password || '')) errors.push('at least one special character');
  return { valid: errors.length === 0, errors };
}`,
      testMode: 'sync',
      tests: [
        { description: 'strong password is valid', code: `const r=validatePassword('Abc12345!'); if(!r.valid) throw new Error('should be valid: '+JSON.stringify(r.errors)); if(r.errors.length!==0) throw new Error('errors should be empty');` },
        { description: 'too short returns error', code: `const r=validatePassword('Ab1!'); if(r.valid) throw new Error('should be invalid'); if(!r.errors.some(e=>e.includes('8 characters'))) throw new Error('missing length error: '+JSON.stringify(r.errors));` },
        { description: 'missing uppercase returns error', code: `const r=validatePassword('abc12345!'); if(r.valid) throw new Error('should be invalid'); if(!r.errors.some(e=>e.includes('uppercase'))) throw new Error('missing uppercase error: '+JSON.stringify(r.errors));` },
        { description: 'missing digit returns error', code: `const r=validatePassword('AbcDEFGH!'); if(r.valid) throw new Error('should be invalid'); if(!r.errors.some(e=>e.includes('digit'))) throw new Error('missing digit error: '+JSON.stringify(r.errors));` },
        { description: 'missing special char returns error', code: `const r=validatePassword('Abc12345x'); if(r.valid) throw new Error('should be invalid'); if(!r.errors.some(e=>e.includes('special'))) throw new Error('missing special char error: '+JSON.stringify(r.errors));` },
        { description: 'multiple rules can fail at once', code: `const r=validatePassword('abc'); if(r.errors.length<3) throw new Error('should have multiple errors: '+JSON.stringify(r.errors));` }
      ]
    },

    // ─── ex-11-5 ─────────────────────────────────────────────
    {
      id: 'ex-11-5', order: 5,
      title: 'Debugging Async Errors',
      description: 'Async errors are the hardest bugs to track down. They disappear silently, show up in wrong places, and corrupt state in ways that look impossible. This exercise teaches you the two patterns that prevent 90% of async debug hell.',
      instructions: `Fix two broken async patterns and implement one correct one.

**1. \`fetchUserData(id)\`** — currently swallows errors silently. Fix it to:
- Wrap the async operation in try/catch
- Re-throw with context: \`throw new Error("fetchUserData failed: " + originalMessage)\`

**2. \`processItems(items, handler)\`** — currently uses \`forEach\` with async callbacks (broken!). Fix it to:
- Process items sequentially using \`for...of\` with \`await\`
- Returns a \`results\` array with each handler's return value

**3. \`withTimeout(promise, ms, label)\`** — implement from scratch:
- Races the promise against a timeout
- If timeout wins: throws \`Error(label + " timed out after " + ms + "ms")\`
- Use \`new Promise((resolve, reject) => ...)\` with \`setTimeout\``,
      initialCode: `// 1. Fix: swallows errors silently
async function fetchUserData(id) {
  // Simulated async DB call
  const dbCall = () => Promise.reject(new Error('Connection refused'));
  const user = await dbCall(); // BUG: error swallowed — fix with try/catch + re-throw
  return user;
}

// 2. Fix: forEach with async (broken — doesn't await)
async function processItems(items, handler) {
  const results = [];
  items.forEach(async (item) => {   // BUG: forEach doesn't await async callbacks
    const result = await handler(item);
    results.push(result);
  });
  return results; // always returns [] before any handler runs!
}

// 3. Implement from scratch
async function withTimeout(promise, ms, label) {
  // race promise against a rejection timeout
}`,
      hints: [
        'fetchUserData: wrap in try/catch, in catch: throw new Error("fetchUserData failed: " + e.message)',
        'processItems: replace forEach with: for (const item of items) { results.push(await handler(item)); }',
        'withTimeout: const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error(label + " timed out after " + ms + "ms")), ms)); return Promise.race([promise, timeout]);'
      ],
      solution: `async function fetchUserData(id) {
  const dbCall = () => Promise.reject(new Error('Connection refused'));
  try {
    const user = await dbCall();
    return user;
  } catch(e) {
    throw new Error('fetchUserData failed: ' + e.message);
  }
}

async function processItems(items, handler) {
  const results = [];
  for (const item of items) {
    results.push(await handler(item));
  }
  return results;
}

async function withTimeout(promise, ms, label) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(label + ' timed out after ' + ms + 'ms')), ms)
  );
  return Promise.race([promise, timeout]);
}`,
      testMode: 'async',
      tests: [
        { description: 'fetchUserData throws with context message', code: `let threw=false; try{await fetchUserData(1);}catch(e){threw=true; if(!e.message.includes('fetchUserData failed')) throw new Error('wrong error: '+e.message);} if(!threw) throw new Error('should throw');` },
        { description: 'processItems processes all items and returns results', code: `const results=await processItems([1,2,3], async(x)=>x*2); if(JSON.stringify(results)!=='[2,4,6]') throw new Error('results: '+JSON.stringify(results));` },
        { description: 'processItems processes sequentially', code: `const order=[]; await processItems(['a','b','c'], async(x)=>{order.push(x);}); if(order.join('')!=='abc') throw new Error('order: '+order.join(''));` },
        { description: 'withTimeout resolves when promise is fast', code: `const result=await withTimeout(Promise.resolve('ok'), 1000, 'test'); if(result!=='ok') throw new Error('result: '+result);` },
        { description: 'withTimeout rejects when timeout fires first', code: `let threw=false; try{await withTimeout(new Promise(()=>{}), 1, 'myOp');}catch(e){threw=true; if(!e.message.includes('timed out')) throw new Error('wrong msg: '+e.message); if(!e.message.includes('myOp')) throw new Error('missing label: '+e.message);} if(!threw) throw new Error('should timeout');` }
      ]
    }
  ]
};
