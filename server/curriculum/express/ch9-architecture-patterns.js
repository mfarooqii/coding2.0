'use strict';
/**
 * Express Chapter 9 — Architecture Patterns
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'express-ch9',
      title: 'Architecture Patterns',
      description: 'This is where good developers become great ones. How you organize your code matters as much as whether it works. Service layers, repositories, dependency injection — these aren\'t buzzwords, they\'re the difference between a codebase that\'s easy to change vs one that\'s a tangled mess you\'re afraid to touch.',
      order: 9,
      exercises: [
        {
          id: 'ex-9-1', order: 1,
          title: 'Service Layer Pattern',
          description: 'Route handlers should be thin. Business logic doesn\'t belong in routes — it belongs in services. A service is just a regular JS class or object that handles business rules. Routes just call services and return what they say. This makes your code testable, reusable, and readable at a glance.',
          instructions: `Build a \`UserService\` class with business logic separated from routes:

**UserService class:**
- Constructor takes \`(userStore = [])\` — an in-memory array
- \`getAllUsers()\` — returns all users
- \`getUserById(id)\` — returns user or throws \`Error('User not found')\`
- \`createUser({ name, email })\` — validates that name and email are provided (throw \`Error('name and email are required')\`), creates user with id, returns it
- \`deleteUser(id)\` — removes user, throws \`Error('User not found')\` if not found

**Routes (thin — just call service):**
- \`GET /users\` → service.getAllUsers()
- \`GET /users/:id\` → service.getUserById(id)
- \`POST /users\` → service.createUser(req.body)
- \`DELETE /users/:id\` → service.deleteUser(id), respond 204

Use asyncHandler and an error handler that returns 404 for 'User not found', 400 for validation errors, 500 otherwise.`,
          initialCode: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

class UserService {
  constructor(userStore = []) {
    this.store = userStore;
    this._nextId = 1;
  }

  getAllUsers() { }
  getUserById(id) { }
  createUser({ name, email }) { }
  deleteUser(id) { }
}

const userService = new UserService();

app.get('/users', asyncHandler(async (req, res) => { }));
app.get('/users/:id', asyncHandler(async (req, res) => { }));
app.post('/users', asyncHandler(async (req, res) => { }));
app.delete('/users/:id', asyncHandler(async (req, res) => { }));

app.use((err, req, res, next) => {
  // 404, 400, or 500 based on error message
});

app.listen(3000);`,
          hints: [
            'Store users as objects: { id: this._nextId++, name, email }',
            'getUserById: use this.store.find(u => u.id === id) — note id might need parseInt',
            'deleteUser: use this.store.findIndex then splice',
            'In error handler: check err.message for "not found" → 404, "required" → 400'
          ],
          solution: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

class UserService {
  constructor(userStore = []) {
    this.store = userStore;
    this._nextId = 1;
  }
  getAllUsers() { return this.store; }
  getUserById(id) {
    const user = this.store.find(u => u.id === id);
    if (!user) throw new Error('User not found');
    return user;
  }
  createUser({ name, email }) {
    if (!name || !email) throw new Error('name and email are required');
    const user = { id: this._nextId++, name, email };
    this.store.push(user);
    return user;
  }
  deleteUser(id) {
    const idx = this.store.findIndex(u => u.id === id);
    if (idx === -1) throw new Error('User not found');
    this.store.splice(idx, 1);
  }
}

const userService = new UserService();

app.get('/users', asyncHandler(async (req, res) => {
  res.json(userService.getAllUsers());
}));
app.get('/users/:id', asyncHandler(async (req, res) => {
  res.json(userService.getUserById(parseInt(req.params.id)));
}));
app.post('/users', asyncHandler(async (req, res) => {
  const user = userService.createUser(req.body);
  res.status(201).json(user);
}));
app.delete('/users/:id', asyncHandler(async (req, res) => {
  userService.deleteUser(parseInt(req.params.id));
  res.status(204).send();
}));

app.use((err, req, res, next) => {
  if (err.message === 'User not found') return res.status(404).json({ error: err.message });
  if (err.message.includes('required')) return res.status(400).json({ error: err.message });
  res.status(500).json({ error: err.message });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /users returns empty array initially', code: `const r=await __requestAsync('GET','/users'); if(!Array.isArray(r.body)) throw new Error('expected array, got: '+JSON.stringify(r.body));` },
            { description: 'POST /users creates a user (201)', code: `const r=await __requestAsync('POST','/users',{body:{name:'Alice',email:'alice@test.com'}}); if(r.status!==201) throw new Error('status: '+r.status); if(!r.body.id||r.body.name!=='Alice') throw new Error(JSON.stringify(r.body));` },
            { description: 'POST /users returns 400 when fields missing', code: `const r=await __requestAsync('POST','/users',{body:{name:'Bob'}}); if(r.status!==400) throw new Error('status: '+r.status); if(!r.body.error) throw new Error('no error field');` },
            { description: 'GET /users/:id returns 404 for missing user', code: `const r=await __requestAsync('GET','/users/999'); if(r.status!==404) throw new Error('status: '+r.status);` },
            { description: 'DELETE /users/:id returns 204', code: `await __requestAsync('POST','/users',{body:{name:'C',email:'c@c.com'}}); const r=await __requestAsync('DELETE','/users/1'); if(r.status!==204) throw new Error('status: '+r.status);` }
          ]
        },
        {
          id: 'ex-9-2', order: 2,
          title: 'Repository Pattern',
          description: 'What if you want to swap your in-memory store for a real database later — without rewriting your business logic? That\'s what the Repository pattern is for. It abstracts data access behind a consistent interface. Your service doesn\'t care if data lives in memory, SQLite, or Postgres. It just calls repo methods.',
          instructions: `Build a \`UserRepository\` and a \`UserService\` that uses it:

**UserRepository class:**
- \`findAll()\` — returns all users
- \`findById(id)\` — returns user or null
- \`save(userData)\` — saves and returns user with auto-generated id
- \`remove(id)\` — removes user, returns true if found, false if not

**UserService class (uses repo, not raw data):**
- \`constructor(userRepo)\` — takes repo as dependency
- \`listUsers()\` — returns repo.findAll()
- \`getUser(id)\` — calls repo.findById, throws 'Not found' if null
- \`addUser(data)\` — validates name required, calls repo.save
- \`removeUser(id)\` — calls repo.remove, throws 'Not found' if false

**Routes:**
- \`GET /users\` → service.listUsers()
- \`POST /users\` → service.addUser(req.body), 201
- \`DELETE /users/:id\` → service.removeUser(id), 204`,
          initialCode: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

class UserRepository {
  constructor() {
    this._store = [];
    this._seq = 1;
  }
  findAll() { }
  findById(id) { }
  save(userData) { }
  remove(id) { }
}

class UserService {
  constructor(userRepo) {
    this.repo = userRepo;
  }
  listUsers() { }
  getUser(id) { }
  addUser(data) { }
  removeUser(id) { }
}

const service = new UserService(new UserRepository());

app.get('/users', asyncHandler(async (req, res) => { }));
app.post('/users', asyncHandler(async (req, res) => { }));
app.delete('/users/:id', asyncHandler(async (req, res) => { }));

app.use((err, req, res, next) => {
  const status = err.message.includes('Not found') ? 404 : err.message.includes('required') ? 400 : 500;
  res.status(status).json({ error: err.message });
});

app.listen(3000);`,
          hints: [
            'repo.findById: this._store.find(u => u.id === id) ?? null',
            'repo.save: const user = { id: this._seq++, ...userData }; this._store.push(user); return user;',
            'repo.remove: use findIndex and splice, return true/false',
            'service.getUser: const u = await this.repo.findById(id); if(!u) throw new Error(\'Not found\')'
          ],
          solution: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

class UserRepository {
  constructor() { this._store = []; this._seq = 1; }
  findAll() { return this._store; }
  findById(id) { return this._store.find(u => u.id === id) ?? null; }
  save(userData) {
    const user = { id: this._seq++, ...userData };
    this._store.push(user);
    return user;
  }
  remove(id) {
    const idx = this._store.findIndex(u => u.id === id);
    if (idx === -1) return false;
    this._store.splice(idx, 1);
    return true;
  }
}

class UserService {
  constructor(userRepo) { this.repo = userRepo; }
  listUsers() { return this.repo.findAll(); }
  getUser(id) {
    const u = this.repo.findById(id);
    if (!u) throw new Error('Not found');
    return u;
  }
  addUser(data) {
    if (!data.name) throw new Error('name is required');
    return this.repo.save(data);
  }
  removeUser(id) {
    const removed = this.repo.remove(id);
    if (!removed) throw new Error('Not found');
  }
}

const service = new UserService(new UserRepository());

app.get('/users', asyncHandler(async (req, res) => {
  res.json(service.listUsers());
}));
app.post('/users', asyncHandler(async (req, res) => {
  res.status(201).json(service.addUser(req.body));
}));
app.delete('/users/:id', asyncHandler(async (req, res) => {
  service.removeUser(parseInt(req.params.id));
  res.status(204).send();
}));

app.use((err, req, res, next) => {
  const status = err.message.includes('Not found') ? 404 : err.message.includes('required') ? 400 : 500;
  res.status(status).json({ error: err.message });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /users returns array', code: `const r=await __requestAsync('GET','/users'); if(!Array.isArray(r.body)) throw new Error('expected array');` },
            { description: 'POST /users creates user', code: `const r=await __requestAsync('POST','/users',{body:{name:'Alice'}}); if(r.status!==201||!r.body.id) throw new Error('status:'+r.status+' body:'+JSON.stringify(r.body));` },
            { description: 'POST /users validates name required', code: `const r=await __requestAsync('POST','/users',{body:{}}); if(r.status!==400) throw new Error('status: '+r.status);` },
            { description: 'DELETE /users/:id returns 204', code: `await __requestAsync('POST','/users',{body:{name:'B'}}); const r=await __requestAsync('DELETE','/users/1'); if(r.status!==204) throw new Error('status: '+r.status);` },
            { description: 'DELETE /users/:id returns 404 for unknown', code: `const r=await __requestAsync('DELETE','/users/9999'); if(r.status!==404) throw new Error('status: '+r.status);` }
          ]
        },
        {
          id: 'ex-9-3', order: 3,
          title: 'Dependency Injection via Factories',
          description: 'Hard-coded dependencies are the enemy of testable code. Dependency Injection (DI) means passing dependencies in rather than importing/creating them inside the function. You\'ve already been doing it with constructors — now let\'s do it with factory functions, which is the most common Node.js pattern.',
          instructions: `Build a service factory and route factory pattern:

**1. \`createLogger(prefix)\`** — returns an object with:
- \`info(msg)\` — stores \`\`[\${prefix}] INFO: \${msg}\`\` in internal array
- \`error(msg)\` — stores \`\`[\${prefix}] ERROR: \${msg}\`\`
- \`getLogs()\` — returns the array

**2. \`createProductService(logger)\`** — returns an object with:
- \`list()\` — logs 'Listing products', returns \`[{id:1,name:'Widget'}]\`
- \`create(data)\` — validates name required (throw), logs 'Created: ' + name, returns \`{id:2,...data}\`

**3. Wire up routes:**
- \`GET /products\` → service.list(), return json
- \`POST /products\` → service.create(req.body), 201

The logger and service are created outside the routes — injected via closure.`,
          initialCode: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function createLogger(prefix) {
  // return { info, error, getLogs }
}

function createProductService(logger) {
  // return { list, create }
}

// Wire up
const logger = createLogger('products');
const productService = createProductService(logger);

app.get('/products', asyncHandler(async (req, res) => { }));
app.post('/products', asyncHandler(async (req, res) => { }));

app.use((err, req, res, next) => {
  const status = err.message.includes('required') ? 400 : 500;
  res.status(status).json({ error: err.message });
});

app.listen(3000);`,
          hints: [
            'createLogger: keep a logs array in the closure, push to it in info/error',
            'createProductService: use the logger param — call logger.info() in list() and create()',
            'create(): if(!data.name) throw new Error(\'name is required\')',
            'The key insight: createProductService doesn\'t import logger — it receives it. Easy to swap for tests.'
          ],
          solution: `const express = require('express');
const app = express();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function createLogger(prefix) {
  const logs = [];
  return {
    info(msg) { logs.push(\`[\${prefix}] INFO: \${msg}\`); },
    error(msg) { logs.push(\`[\${prefix}] ERROR: \${msg}\`); },
    getLogs() { return logs; }
  };
}

function createProductService(logger) {
  return {
    list() {
      logger.info('Listing products');
      return [{ id: 1, name: 'Widget' }];
    },
    create(data) {
      if (!data.name) throw new Error('name is required');
      logger.info('Created: ' + data.name);
      return { id: 2, ...data };
    }
  };
}

const logger = createLogger('products');
const productService = createProductService(logger);

app.get('/products', asyncHandler(async (req, res) => {
  res.json(productService.list());
}));
app.post('/products', asyncHandler(async (req, res) => {
  res.status(201).json(productService.create(req.body));
}));

app.use((err, req, res, next) => {
  const status = err.message.includes('required') ? 400 : 500;
  res.status(status).json({ error: err.message });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /products returns array', code: `const r=await __requestAsync('GET','/products'); if(!Array.isArray(r.body)||r.body.length===0) throw new Error('expected non-empty array, got: '+JSON.stringify(r.body));` },
            { description: 'GET /products item has id and name', code: `const r=await __requestAsync('GET','/products'); if(!r.body[0].id||!r.body[0].name) throw new Error('missing id or name: '+JSON.stringify(r.body[0]));` },
            { description: 'POST /products creates product (201)', code: `const r=await __requestAsync('POST','/products',{body:{name:'Gadget'}}); if(r.status!==201||r.body.name!=='Gadget') throw new Error('status:'+r.status+' body:'+JSON.stringify(r.body));` },
            { description: 'POST /products validates name required (400)', code: `const r=await __requestAsync('POST','/products',{body:{}}); if(r.status!==400) throw new Error('status: '+r.status);` },
            { description: 'createLogger prefix appears in logs', code: `const log=createLogger('test'); log.info('hello'); const logs=log.getLogs(); if(!logs[0].includes('test')||!logs[0].includes('hello')) throw new Error('log: '+logs[0]);` }
          ]
        }
      ]
    };
