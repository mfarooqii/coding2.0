'use strict';
/**
 * Express Chapter 1 — Express Basics & Routing
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'ex-ch-1', order: 1,
      title: 'Express Basics & Routing',
      description: 'The foundation: spin up a server, define routes, handle parameters and query strings.',
      exercises: [
        {
          id: 'ex-1-1', order: 1,
          title: 'Your First Express Server',
          description: 'You\'ve heard "Express is just a Node.js framework" — but what does that actually mean? In this exercise you\'ll build your first server from scratch. Three routes, clean responses, and you\'ll immediately see the pattern that every Express app uses forever.',
          instructions: `Create an Express app with these routes:
1. \`GET /\` → responds with \`"Hello, Express!"\`
2. \`GET /health\` → responds with JSON \`{ status: 'ok', version: '1.0.0' }\`
3. \`GET /about\` → responds with JSON \`{ app: 'My API', author: 'Your Name' }\`

The app should listen on port 3000 (in our sandbox, app.listen() is a no-op — focus on the routes).

**How to think about it:** Every Express route is just a URL pattern + a function. \`app.get('/path', (req, res) => { ... })\`. That function gets called on every matching request. The \`res\` object is how you talk back.`,
          initialCode: `const express = require('express');
const app = express();

// 1. Root route
app.get('/', (req, res) => {
  // send plain text: Hello, Express!
});

// 2. Health check
app.get('/health', (req, res) => {
  // send JSON
});

// 3. About
app.get('/about', (req, res) => {
  // send JSON
});

app.listen(3000, () => console.log('Server running on port 3000'));`,
          hints: [
            'res.send("Hello, Express!") for plain text responses',
            'res.json({ key: "value" }) for JSON responses',
            'Each route handler receives (req, res) and must call a response method'
          ],
          solution: `const express = require('express');
const app = express();

app.get('/', (req, res) => res.send('Hello, Express!'));

app.get('/health', (req, res) => res.json({ status: 'ok', version: '1.0.0' }));

app.get('/about', (req, res) => res.json({ app: 'My API', author: 'Your Name' }));

app.listen(3000, () => console.log('Server running on port 3000'));`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET / returns "Hello, Express!"', code: `const r=__request('GET','/'); if(r.body!=='Hello, Express!') throw new Error('Expected "Hello, Express!", got: '+JSON.stringify(r.body));` },
            { description: 'GET /health returns ok status', code: `const r=__request('GET','/health'); if(!r.body||r.body.status!=='ok') throw new Error(JSON.stringify(r.body)); if(r.body.version!=='1.0.0') throw new Error('version: '+r.body.version);` },
            { description: 'GET /about returns app info', code: `const r=__request('GET','/about'); if(!r.body||!r.body.app) throw new Error(JSON.stringify(r.body));` }
          ]
        },
        {
          id: 'ex-1-2', order: 2,
          title: 'Route Parameters',
          description: 'Dynamic URL segments capture variable data from the URL path.',
          instructions: `Create these routes using route parameters:

1. \`GET /users/:id\` → \`{ userId: "123", message: "User found" }\`
2. \`GET /posts/:postId/comments/:commentId\` → \`{ postId, commentId }\`
3. \`GET /products/:id\` → if id is not numeric return \`{ error: "Invalid ID" }\` with status 400, else return \`{ productId: id }\``,
          initialCode: `const express = require('express');
const app = express();

// 1. User by ID
app.get('/users/:id', (req, res) => {
  // Access req.params.id
});

// 2. Nested params
app.get('/posts/:postId/comments/:commentId', (req, res) => {
});

// 3. Validated product ID
app.get('/products/:id', (req, res) => {
  // Validate that id is numeric
});

app.listen(3000);`,
          hints: [
            'Access URL params with req.params.id, req.params.postId, etc.',
            'Check if a string is numeric: /^\\d+$/.test(id) or !isNaN(id)',
            'For 400 errors: res.status(400).json({ error: "..." })',
            'Destructure params for cleaner code: const { postId, commentId } = req.params'
          ],
          solution: `const express = require('express');
const app = express();

app.get('/users/:id', (req, res) => {
  res.json({ userId: req.params.id, message: 'User found' });
});

app.get('/posts/:postId/comments/:commentId', (req, res) => {
  const { postId, commentId } = req.params;
  res.json({ postId, commentId });
});

app.get('/products/:id', (req, res) => {
  const { id } = req.params;
  if (!/^\\d+$/.test(id)) return res.status(400).json({ error: 'Invalid ID' });
  res.json({ productId: id });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /users/:id returns user object', code: `const r=__request('GET','/users/42'); if(!r.body||r.body.userId!=='42') throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /posts/:pid/comments/:cid returns both params', code: `const r=__request('GET','/posts/5/comments/99'); if(!r.body||r.body.postId!=='5'||r.body.commentId!=='99') throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /products/:id validates numeric', code: `const ok=__request('GET','/products/123'); if(!ok.body||ok.status!==200) throw new Error('valid id failed: '+JSON.stringify(ok)); const bad=__request('GET','/products/abc'); if(bad.status!==400||!bad.body.error) throw new Error('invalid id should 400: '+JSON.stringify(bad));` }
          ]
        },
        {
          id: 'ex-1-3', order: 3,
          title: 'Query Parameters & POST Body',
          description: 'Query strings pass optional data; request bodies carry complex payloads. Both are essential for REST APIs.',
          instructions: `Create these routes:

1. \`GET /search?q=term&limit=10&page=1\` → \`{ query: q, limit: 10 (number), page: 1 (number), results: [] }\` (limit defaults to 10, page to 1)
2. \`POST /users\` → reads JSON body with \`{ name, email }\`, validates both are present, returns \`{ id: 1, name, email, createdAt: "2024-01-01" }\` (use any createdAt string)
3. \`POST /echo\` → returns the request body as-is

Add \`express.json()\` middleware.`,
          initialCode: `const express = require('express');
const app = express();

// Enable JSON body parsing
app.use(express.json());

// 1. Search with query params
app.get('/search', (req, res) => {
  // req.query has the query params as strings; convert numbers
});

// 2. Create user
app.post('/users', (req, res) => {
  // Validate name and email exist
});

// 3. Echo
app.post('/echo', (req, res) => {
});

app.listen(3000);`,
          hints: [
            'Access query params: const { q, limit = "10", page = "1" } = req.query',
            'Convert to numbers: parseInt(limit, 10)',
            'Access request body: const { name, email } = req.body (after express.json() middleware)',
            'Return 400 if missing fields: if (!name || !email) return res.status(400).json({ error: "name and email required" })'
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

app.get('/search', (req, res) => {
  const { q = '', limit = '10', page = '1' } = req.query;
  res.json({ query: q, limit: parseInt(limit, 10), page: parseInt(page, 10), results: [] });
});

app.post('/users', (req, res) => {
  const { name, email } = req.body || {};
  if (!name || !email) return res.status(400).json({ error: 'name and email required' });
  res.status(201).json({ id: 1, name, email, createdAt: '2024-01-01' });
});

app.post('/echo', (req, res) => res.json(req.body));

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /search returns query structure', code: `const r=__request('GET','/search',{query:{q:'express',limit:'5',page:'2'}}); if(!r.body||r.body.query!=='express') throw new Error(JSON.stringify(r.body)); if(typeof r.body.limit!=='number') throw new Error('limit should be number, got '+typeof r.body.limit); if(r.body.limit!==5) throw new Error('limit should be 5, got '+r.body.limit);` },
            { description: 'POST /users creates user', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'alice@test.com'}}); if(r.status!==201) throw new Error('status '+r.status); if(!r.body||r.body.name!=='Alice') throw new Error(JSON.stringify(r.body));` },
            { description: 'POST /users validates required fields', code: `const r=__request('POST','/users',{body:{name:'Alice'}}); if(r.status!==400) throw new Error('missing email should 400, got '+r.status);` },
            { description: 'POST /echo mirrors body', code: `const r=__request('POST','/echo',{body:{hello:'world'}}); if(!r.body||r.body.hello!=='world') throw new Error(JSON.stringify(r.body));` }
          ]
        },
        {
          id: 'ex-1-4', order: 4,
          title: 'HTTP Status Codes & Response Methods',
          description: 'HTTP status codes communicate the result of every request. Using them correctly is what separates amateur from professional APIs.',
          instructions: `Create routes demonstrating proper status code usage:

1. \`GET /resource/:id\` → if id==="not-found" return 404, if id==="error" return 500, else return 200 with \`{ id }\`
2. \`POST /resource\` → return 201 Created with \`{ created: true, id: Date.now() }\`
3. \`DELETE /resource/:id\` → return 204 No Content (no body)
4. \`PUT /resource/:id\` → if body.name is missing return 422 Unprocessable Entity, else return 200 with updated data`,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

app.get('/resource/:id', (req, res) => {
  const { id } = req.params;
  // return 404 for 'not-found', 500 for 'error', 200 otherwise
});

app.post('/resource', (req, res) => {
  // 201 Created
});

app.delete('/resource/:id', (req, res) => {
  // 204 No Content
});

app.put('/resource/:id', (req, res) => {
  // Validate body.name, return 422 or 200
});

app.listen(3000);`,
          hints: [
            'Chain status: res.status(404).json({ error: "Not found" })',
            '204 No Content: res.status(204).end() — no body!',
            '201 Created: res.status(201).json({ created: true, id: 1 })',
            '422 Unprocessable Entity: res.status(422).json({ error: "Validation failed" })'
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

app.get('/resource/:id', (req, res) => {
  const { id } = req.params;
  if (id === 'not-found') return res.status(404).json({ error: 'Not found' });
  if (id === 'error') return res.status(500).json({ error: 'Internal error' });
  res.json({ id });
});

app.post('/resource', (req, res) => res.status(201).json({ created: true, id: Date.now() }));

app.delete('/resource/:id', (req, res) => res.status(204).end());

app.put('/resource/:id', (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(422).json({ error: 'name is required' });
  res.json({ id: req.params.id, name, updated: true });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /resource/:id returns correct statuses', code: `const ok=__request('GET','/resource/123'); if(ok.status!==200) throw new Error('200 case: '+ok.status); const nf=__request('GET','/resource/not-found'); if(nf.status!==404) throw new Error('404 case: '+nf.status); const err=__request('GET','/resource/error'); if(err.status!==500) throw new Error('500 case: '+err.status);` },
            { description: 'POST /resource returns 201', code: `const r=__request('POST','/resource'); if(r.status!==201) throw new Error('got '+r.status); if(!r.body||!r.body.created) throw new Error(JSON.stringify(r.body));` },
            { description: 'DELETE /resource returns 204', code: `const r=__request('DELETE','/resource/1'); if(r.status!==204) throw new Error('got '+r.status);` },
            { description: 'PUT /resource validates body', code: `const ok=__request('PUT','/resource/1',{body:{name:'Test'}}); if(ok.status!==200) throw new Error('200 case: '+ok.status); const bad=__request('PUT','/resource/1',{body:{}}); if(bad.status!==422) throw new Error('422 case: '+bad.status);` }
          ]
        }
      ]
    };
