'use strict';
/**
 * Express Chapter 3 — REST API Design
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'ex-ch-3', order: 3,
      title: 'REST API Design',
      description: 'Build professional, consistent REST APIs with proper CRUD operations, pagination, filtering, and error handling.',
      exercises: [
        {
          id: 'ex-3-1', order: 1,
          title: 'Full CRUD API',
          description: 'This is the exercise you\'ll build muscle memory on. CRUD — Create, Read, Update, Delete — is the backbone of 90% of backend work. Nail this pattern, and you can build almost anything. We\'re doing a TODO API because it\'s dead simple to understand, so you can focus on the HTTP patterns.',
          instructions: `Build a complete in-memory TODO list API:

- \`GET /todos\` → returns all todos (array)
- \`GET /todos/:id\` → returns one todo or 404
- \`POST /todos\` → creates a todo from \`{ title, completed = false }\`, returns it with generated id and \`createdAt\`
- \`PUT /todos/:id\` → updates todo by id (title and/or completed), returns updated todo or 404
- \`DELETE /todos/:id\` → deletes todo, returns 204 or 404

Store data in a \`todos\` array (in-memory).`,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

let todos = [];
let nextId = 1;

app.get('/todos', (req, res) => {
});

app.get('/todos/:id', (req, res) => {
});

app.post('/todos', (req, res) => {
  // Validate title exists
});

app.put('/todos/:id', (req, res) => {
});

app.delete('/todos/:id', (req, res) => {
});

app.listen(3000);`,
          hints: [
            'Store todos as objects: { id, title, completed, createdAt }',
            'For GET /:id: const todo = todos.find(t => t.id === parseInt(id))',
            'For POST: todos.push({ id: nextId++, title, completed: false, createdAt: new Date().toISOString() })',
            'For DELETE: find the index, splice it out, return 204',
            'For PUT: spread existing todo with updates: todos[idx] = { ...todos[idx], ...updates }'
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

let todos = [];
let nextId = 1;

app.get('/todos', (req, res) => res.json(todos));

app.get('/todos/:id', (req, res) => {
  const todo = todos.find(t => t.id === parseInt(req.params.id));
  if (!todo) return res.status(404).json({ error: 'Todo not found' });
  res.json(todo);
});

app.post('/todos', (req, res) => {
  const { title, completed = false } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title is required' });
  const todo = { id: nextId++, title, completed, createdAt: new Date().toISOString() };
  todos.push(todo);
  res.status(201).json(todo);
});

app.put('/todos/:id', (req, res) => {
  const idx = todos.findIndex(t => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Todo not found' });
  todos[idx] = { ...todos[idx], ...req.body };
  res.json(todos[idx]);
});

app.delete('/todos/:id', (req, res) => {
  const idx = todos.findIndex(t => t.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Todo not found' });
  todos.splice(idx, 1);
  res.status(204).end();
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'POST creates a todo', code: `const r=__request('POST','/todos',{body:{title:'Buy milk'}}); if(r.status!==201) throw new Error('status '+r.status); if(!r.body.id||r.body.title!=='Buy milk') throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /todos lists all', code: `__request('POST','/todos',{body:{title:'Task 1'}}); __request('POST','/todos',{body:{title:'Task 2'}}); const r=__request('GET','/todos'); if(!Array.isArray(r.body)) throw new Error('should be array'); if(r.body.length<2) throw new Error('should have tasks: '+r.body.length);` },
            { description: 'GET /todos/:id finds by id', code: `const created=__request('POST','/todos',{body:{title:'Find me'}}); const id=created.body.id; const r=__request('GET','/todos/'+id); if(r.status!==200||r.body.title!=='Find me') throw new Error(JSON.stringify(r.body));` },
            { description: 'PUT updates a todo', code: `const created=__request('POST','/todos',{body:{title:'Old'}}); const id=created.body.id; const r=__request('PUT','/todos/'+id,{body:{title:'New',completed:true}}); if(r.body.title!=='New'||r.body.completed!==true) throw new Error(JSON.stringify(r.body));` },
            { description: 'DELETE removes a todo', code: `const created=__request('POST','/todos',{body:{title:'Delete me'}}); const id=created.body.id; const del=__request('DELETE','/todos/'+id); if(del.status!==204) throw new Error('delete status: '+del.status); const get=__request('GET','/todos/'+id); if(get.status!==404) throw new Error('should 404 after delete: '+get.status);` }
          ]
        },
        {
          id: 'ex-3-2', order: 2,
          title: 'Authentication with JWT',
          description: 'JWT (JSON Web Tokens) are the industry standard for stateless authentication. Build a complete auth flow.',
          instructions: `Build a JWT authentication system (simplified, no external libraries):

1. \`createToken(payload, secret)\` – encodes payload as base64 + signs with secret, returns \`"header.payload.signature"\`
2. \`verifyToken(token, secret)\` – decodes and verifies, throws if invalid or expired
3. \`authenticate\` – middleware that reads \`Authorization: Bearer <token>\` header, verifies, attaches \`req.user\`
4. \`POST /login\` – accepts \`{ username, password }\`; if password === 'secret123', return a token; else 401
5. \`GET /me\` – protected with authenticate middleware, returns \`req.user\``,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

const SECRET = 'my-secret-key';

// Simple token creation (base64 encode the payload + sign it)
function createToken(payload, secret) {
  const header = btoa(JSON.stringify({ alg: 'simple', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  // Create a simple signature by combining header, body, and secret
  const signature = btoa(header + '.' + body + secret);
  return header + '.' + body + '.' + signature;
}

// Verify the token
function verifyToken(token, secret) {
  // Split, verify signature, decode payload
}

// Auth middleware
function authenticate(req, res, next) {
  // Get token from Authorization header
  // Verify it and attach req.user
}

app.post('/login', (req, res) => {
  // Check credentials and return token
});

app.get('/me', authenticate, (req, res) => {
  // Return req.user
});

app.listen(3000);`,
          hints: [
            'verifyToken: split token by ".", recreate expected signature, compare with btoa(header+"."+body+secret)',
            'If signatures don\'t match, throw new Error("Invalid token")',
            'authenticate: const authHeader = req.headers.authorization; if(!authHeader) return res.status(401).json({error:"No token"})',
            'authenticate: const token = authHeader.split(" ")[1]; then try { req.user = verifyToken(token,SECRET); next(); } catch(e) { res.status(401)... }'
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());
const SECRET = 'my-secret-key';

function createToken(payload, secret) {
  const header = btoa(JSON.stringify({ alg: 'simple', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  const signature = btoa(header + '.' + body + secret);
  return header + '.' + body + '.' + signature;
}

function verifyToken(token, secret) {
  const [header, body, signature] = token.split('.');
  const expected = btoa(header + '.' + body + secret);
  if (signature !== expected) throw new Error('Invalid token');
  return JSON.parse(atob(body));
}

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = verifyToken(auth.split(' ')[1], SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
}

app.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || password !== 'secret123') return res.status(401).json({ error: 'Invalid credentials' });
  const token = createToken({ username, role: 'user' }, SECRET);
  res.json({ token, username });
});

app.get('/me', authenticate, (req, res) => res.json(req.user));
app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP + '\nconst btoa = (s) => Buffer.from(String(s)).toString("base64"); const atob = (s) => Buffer.from(s, "base64").toString();',
          tests: [
            { description: 'POST /login returns token for valid credentials', code: `const r=__request('POST','/login',{body:{username:'alice',password:'secret123'}}); if(r.status!==200) throw new Error('status '+r.status); if(!r.body.token) throw new Error('no token: '+JSON.stringify(r.body));` },
            { description: 'POST /login rejects wrong password', code: `const r=__request('POST','/login',{body:{username:'alice',password:'wrong'}}); if(r.status!==401) throw new Error('should 401: '+r.status);` },
            { description: 'GET /me works with valid token', code: `const login=__request('POST','/login',{body:{username:'alice',password:'secret123'}}); const token=login.body.token; const me=__request('GET','/me',{headers:{authorization:'Bearer '+token}}); if(me.status!==200) throw new Error('status '+me.status); if(!me.body.username) throw new Error(JSON.stringify(me.body));` },
            { description: 'GET /me rejects without token', code: `const r=__request('GET','/me'); if(r.status!==401) throw new Error('should 401 without token: '+r.status);` }
          ]
        }
      ]
    };
