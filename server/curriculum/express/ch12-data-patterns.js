'use strict';
/**
 * Express Chapter 12 — Data Persistence Patterns
 * -----------------------------------------------
 * 5 exercises on patterns every backend developer uses daily:
 * repository abstraction, pagination, soft deletes, optimistic
 * locking, and batch operations.
 *
 * Exercises:
 *  ex-12-1  Repository pattern (in-memory DB abstraction)
 *  ex-12-2  Cursor-based pagination
 *  ex-12-3  Soft deletes & audit log
 *  ex-12-4  Optimistic locking (version-based conflict detection)
 *  ex-12-5  Batch create & upsert
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports = {
  id: 'express-ch12',
  order: 12,
  title: 'Data Persistence Patterns',
  description: 'Every real app has a data layer. This chapter teaches the patterns that keep your data layer clean, testable, and correct: the repository abstraction, pagination, soft deletes, optimistic locking, and batch operations.',

  exercises: [
    // ─── ex-12-1 ─────────────────────────────────────────────
    {
      id: 'ex-12-1', order: 1,
      title: 'Repository Pattern',
      description: 'Direct DB calls scattered through route handlers are untestable and fragile. The repository pattern gives you a clean data layer that you can swap, mock, and test independently.',
      instructions: `Implement \`createRepository()\` — an in-memory repository for a \`users\` collection.

Methods required:
- \`findAll()\` — returns all non-deleted users
- \`findById(id)\` — returns user or \`null\`
- \`create(data)\` — auto-assigns \`id\` (incrementing integer), returns created user
- \`update(id, patch)\` — merges patch into user, returns updated user or \`null\` if not found
- \`delete(id)\` — removes user, returns \`true\` if deleted, \`false\` if not found

Then wire it to an Express API:
- \`GET /users\` → findAll
- \`POST /users\` → create  
- \`GET /users/:id\` → findById (404 if null)
- \`PUT /users/:id\` → update (404 if null)
- \`DELETE /users/:id\` → delete (404 if false)`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function createRepository() {
  let nextId = 1;
  const store = [];

  return {
    findAll() { /* return all users */ },
    findById(id) { /* find by id, return null if not found */ },
    create(data) { /* assign id, push to store, return new user */ },
    update(id, patch) { /* merge patch into user, return updated or null */ },
    delete(id) { /* remove user, return true/false */ }
  };
}

const repo = createRepository();

app.get('/users', (req, res) => res.json(repo.findAll()));

app.post('/users', (req, res) => {
  const user = repo.create(req.body);
  res.status(201).json(user);
});

// Add GET /users/:id, PUT /users/:id, DELETE /users/:id

app.listen(3000);`,
      hints: [
        'create: const user = { id: nextId++, ...data }; store.push(user); return user',
        'findById: return store.find(u => u.id === id) || null',
        'update: const idx = store.findIndex(u => u.id === id); if(idx===-1) return null; Object.assign(store[idx], patch); return store[idx]',
        'delete: const idx = store.findIndex(u => u.id === id); if(idx===-1) return false; store.splice(idx,1); return true'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

function createRepository() {
  let nextId = 1;
  const store = [];
  return {
    findAll() { return [...store]; },
    findById(id) { return store.find(u => u.id === id) || null; },
    create(data) { const user = { id: nextId++, ...data }; store.push(user); return user; },
    update(id, patch) { const u = store.find(u => u.id === id); if (!u) return null; Object.assign(u, patch); return u; },
    delete(id) { const i = store.findIndex(u => u.id === id); if (i === -1) return false; store.splice(i, 1); return true; }
  };
}

const repo = createRepository();

app.get('/users', (req, res) => res.json(repo.findAll()));
app.post('/users', (req, res) => res.status(201).json(repo.create(req.body)));
app.get('/users/:id', (req, res) => {
  const u = repo.findById(parseInt(req.params.id));
  u ? res.json(u) : res.status(404).json({ error: 'Not found' });
});
app.put('/users/:id', (req, res) => {
  const u = repo.update(parseInt(req.params.id), req.body);
  u ? res.json(u) : res.status(404).json({ error: 'Not found' });
});
app.delete('/users/:id', (req, res) => {
  repo.delete(parseInt(req.params.id)) ? res.status(204).end() : res.status(404).json({ error: 'Not found' });
});
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'POST /users creates user and GET /users returns it', code: `const created=__request('POST','/users',{body:{name:'Alice',email:'a@x.com'}}); if(created.status!==201) throw new Error('POST status: '+created.status); const list=__request('GET','/users'); if(!list.body.find(u=>u.name==='Alice')) throw new Error('user not in list');` },
        { description: 'GET /users/:id returns user', code: `const c=__request('POST','/users',{body:{name:'Bob'}}); const r=__request('GET','/users/'+c.body.id); if(r.status!==200) throw new Error('status: '+r.status); if(r.body.name!=='Bob') throw new Error('name: '+r.body.name);` },
        { description: 'GET /users/:id returns 404 for missing user', code: `const r=__request('GET','/users/999'); if(r.status!==404) throw new Error('status: '+r.status);` },
        { description: 'PUT /users/:id updates user', code: `const c=__request('POST','/users',{body:{name:'Old'}}); const u=__request('PUT','/users/'+c.body.id,{body:{name:'New'}}); if(u.status!==200) throw new Error('status: '+u.status); if(u.body.name!=='New') throw new Error('name: '+u.body.name);` },
        { description: 'DELETE /users/:id removes user', code: `const c=__request('POST','/users',{body:{name:'Del'}}); const d=__request('DELETE','/users/'+c.body.id); if(d.status!==204) throw new Error('delete status: '+d.status); const g=__request('GET','/users/'+c.body.id); if(g.status!==404) throw new Error('should 404 after delete: '+g.status);` }
      ]
    },

    // ─── ex-12-2 ─────────────────────────────────────────────
    {
      id: 'ex-12-2', order: 2,
      title: 'Cursor-Based Pagination',
      description: 'Offset pagination breaks when rows are inserted/deleted between pages. Cursor pagination is stable, performant, and how every serious API at scale works.',
      instructions: `Implement \`GET /posts\` with cursor-based pagination.

Query parameters:
- \`limit\` (default 10, max 50)
- \`cursor\` (optional) — the \`id\` of the last item from the previous page

Response shape:
\`\`\`json
{
  "data": [...posts],
  "nextCursor": "15",    // id of the last item, or null if no more pages
  "hasMore": true
}
\`\`\`

Logic:
1. If cursor provided: start AFTER the post with that id (exclusive)
2. Take \`limit\` items
3. \`hasMore\` = there are more items after this page
4. \`nextCursor\` = last item's id as string, or null if \`!hasMore\`

Seed with 25 posts: \`{ id: 1..25, title: 'Post N', body: 'Content...' }\``,
      initialCode: `const express = require('express');
const app = express();

// Seed 25 posts
const posts = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  title: 'Post ' + (i + 1),
  body: 'Content for post ' + (i + 1)
}));

app.get('/posts', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const cursor = req.query.cursor ? parseInt(req.query.cursor) : null;

  // 1. Find start index (after cursor)
  // 2. Slice limit items
  // 3. Determine hasMore
  // 4. Return { data, nextCursor, hasMore }
});

app.listen(3000);`,
      hints: [
        'Find cursor position: const startIdx = cursor ? posts.findIndex(p => p.id === cursor) + 1 : 0',
        'Slice: const page = posts.slice(startIdx, startIdx + limit)',
        'hasMore: posts.slice(startIdx + limit).length > 0 (or startIdx + limit < posts.length)',
        'nextCursor: hasMore ? String(page[page.length-1].id) : null'
      ],
      solution: `const express = require('express');
const app = express();

const posts = Array.from({ length: 25 }, (_, i) => ({ id: i+1, title: 'Post '+(i+1), body: 'Content '+(i+1) }));

app.get('/posts', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const cursor = req.query.cursor ? parseInt(req.query.cursor) : null;
  const startIdx = cursor ? posts.findIndex(p => p.id === cursor) + 1 : 0;
  const page = posts.slice(startIdx, startIdx + limit);
  const hasMore = startIdx + limit < posts.length;
  res.json({ data: page, nextCursor: hasMore ? String(page[page.length-1].id) : null, hasMore });
});
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'First page returns default 10 items', code: `const r=__request('GET','/posts'); if(r.status!==200) throw new Error('status: '+r.status); if(!Array.isArray(r.body.data)||r.body.data.length!==10) throw new Error('data.length: '+r.body.data.length);` },
        { description: 'hasMore is true on first page, nextCursor is set', code: `const r=__request('GET','/posts'); if(!r.body.hasMore) throw new Error('should have more'); if(!r.body.nextCursor) throw new Error('nextCursor missing');` },
        { description: 'cursor advances to next page', code: `const p1=__request('GET','/posts'); const p2=__request('GET','/posts',{query:{cursor:p1.body.nextCursor}}); if(!Array.isArray(p2.body.data)||p2.body.data.length===0) throw new Error('page 2 empty'); if(p2.body.data[0].id===p1.body.data[0].id) throw new Error('page 2 same as page 1');` },
        { description: 'last page has hasMore false and null nextCursor', code: `const r=__request('GET','/posts',{query:{limit:'50'}}); if(r.body.hasMore!==false) throw new Error('hasMore should be false on last page: '+r.body.hasMore); if(r.body.nextCursor!==null) throw new Error('nextCursor should be null');` },
        { description: 'limit param respected', code: `const r=__request('GET','/posts',{query:{limit:'5'}}); if(r.body.data.length!==5) throw new Error('limit not respected: '+r.body.data.length);` }
      ]
    },

    // ─── ex-12-3 ─────────────────────────────────────────────
    {
      id: 'ex-12-3', order: 3,
      title: 'Soft Deletes & Audit Log',
      description: 'Hard-deleting data is permanent and destroys history. Production systems almost always soft-delete (mark as deleted) and keep an audit trail of who changed what and when.',
      instructions: `Build a \`/documents\` API with soft deletes and audit logging.

**Document schema:** \`{ id, title, content, deletedAt: null, createdAt, updatedAt }\`

**Rules:**
1. \`DELETE /documents/:id\` — sets \`deletedAt\` to ISO timestamp (NOT remove from array)
2. \`GET /documents\` — returns only non-deleted documents (deletedAt is null)
3. \`GET /documents/all\` — returns ALL documents including deleted (for admin/audit)
4. Every \`POST\`, \`PUT\`, \`DELETE\` operation appends to an \`auditLog\` array:
   \`{ action, documentId, timestamp }\` where action is \`'create'\`, \`'update'\`, or \`'delete'\`
5. \`GET /audit-log\` — returns the audit log array`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

const documents = [];
const auditLog = [];
let nextId = 1;

app.post('/documents', (req, res) => {
  // Create document, log 'create' action
});

app.get('/documents', (req, res) => {
  // Return only non-deleted documents
});

app.get('/documents/all', (req, res) => {
  // Return all documents
});

app.put('/documents/:id', (req, res) => {
  // Update document, log 'update' action
});

app.delete('/documents/:id', (req, res) => {
  // Soft delete: set deletedAt, log 'delete' action
});

app.get('/audit-log', (req, res) => res.json(auditLog));

app.listen(3000);`,
      hints: [
        'POST: const doc = { id: nextId++, ...req.body, deletedAt: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }',
        'GET /documents: res.json(documents.filter(d => d.deletedAt === null))',
        'DELETE: find doc by id, set doc.deletedAt = new Date().toISOString(), return 200 or 404',
        'auditLog.push({ action: "delete", documentId: id, timestamp: new Date().toISOString() })'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

const documents = [];
const auditLog = [];
let nextId = 1;

function log(action, documentId) { auditLog.push({ action, documentId, timestamp: new Date().toISOString() }); }

app.post('/documents', (req, res) => {
  const doc = { id: nextId++, title: req.body.title, content: req.body.content || '', deletedAt: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  documents.push(doc);
  log('create', doc.id);
  res.status(201).json(doc);
});

app.get('/documents', (req, res) => res.json(documents.filter(d => d.deletedAt === null)));
app.get('/documents/all', (req, res) => res.json(documents));

app.put('/documents/:id', (req, res) => {
  const doc = documents.find(d => d.id === parseInt(req.params.id));
  if (!doc || doc.deletedAt) return res.status(404).json({ error: 'Not found' });
  Object.assign(doc, req.body, { updatedAt: new Date().toISOString() });
  log('update', doc.id);
  res.json(doc);
});

app.delete('/documents/:id', (req, res) => {
  const doc = documents.find(d => d.id === parseInt(req.params.id));
  if (!doc || doc.deletedAt) return res.status(404).json({ error: 'Not found' });
  doc.deletedAt = new Date().toISOString();
  log('delete', doc.id);
  res.json({ message: 'deleted' });
});

app.get('/audit-log', (req, res) => res.json(auditLog));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'POST creates document and appears in GET /documents', code: `const c=__request('POST','/documents',{body:{title:'Test'}}); if(c.status!==201) throw new Error('POST status: '+c.status); const list=__request('GET','/documents'); if(!list.body.find(d=>d.title==='Test')) throw new Error('not in list');` },
        { description: 'DELETE soft-deletes: doc disappears from GET /documents', code: `const c=__request('POST','/documents',{body:{title:'ToDelete'}}); __request('DELETE','/documents/'+c.body.id); const list=__request('GET','/documents'); if(list.body.find(d=>d.id===c.body.id)) throw new Error('soft-deleted doc still in list');` },
        { description: 'GET /documents/all includes soft-deleted docs', code: `const c=__request('POST','/documents',{body:{title:'Deleted'}}); __request('DELETE','/documents/'+c.body.id); const all=__request('GET','/documents/all'); if(!all.body.find(d=>d.id===c.body.id)) throw new Error('deleted doc missing from /all');` },
        { description: 'soft-deleted doc has deletedAt set', code: `const c=__request('POST','/documents',{body:{title:'SD'}}); __request('DELETE','/documents/'+c.body.id); const all=__request('GET','/documents/all'); const doc=all.body.find(d=>d.id===c.body.id); if(!doc.deletedAt) throw new Error('deletedAt not set');` },
        { description: 'audit log records create and delete actions', code: `const c=__request('POST','/documents',{body:{title:'Audited'}}); __request('DELETE','/documents/'+c.body.id); const log=__request('GET','/audit-log'); const actions=log.body.filter(e=>e.documentId===c.body.id).map(e=>e.action); if(!actions.includes('create')) throw new Error('no create in audit'); if(!actions.includes('delete')) throw new Error('no delete in audit');` }
      ]
    },

    // ─── ex-12-4 ─────────────────────────────────────────────
    {
      id: 'ex-12-4', order: 4,
      title: 'Optimistic Locking',
      description: 'When two users update the same record simultaneously, last-write-wins silently destroys data. Optimistic locking detects conflicts and forces the client to re-fetch and retry.',
      instructions: `Build a \`/config\` endpoint with optimistic locking using a \`version\` field.

**Config record schema:** \`{ id: 1, settings: {}, version: 0 }\`

**\`PUT /config\`** — update config:
- Request body must include \`{ settings, version }\`
- If \`version\` does not match the current record's version → return 409 \`{ error: 'Conflict', currentVersion: N }\`
- If version matches → update settings, **increment version**, return updated config
- Missing \`version\` in body → return 400 \`{ error: 'version required' }\`

**\`GET /config\`** — returns current config (always the latest including version)`,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

let config = { id: 1, settings: { theme: 'dark', lang: 'en' }, version: 0 };

app.get('/config', (req, res) => {
  res.json(config);
});

app.put('/config', (req, res) => {
  const { settings, version } = req.body || {};
  // 1. Validate version present
  // 2. Check for conflict
  // 3. Update settings + increment version
});

app.listen(3000);`,
      hints: [
        'if(version===undefined||version===null) return res.status(400).json({error:"version required"})',
        'if(version!==config.version) return res.status(409).json({error:"Conflict",currentVersion:config.version})',
        'Update: config = { ...config, settings: { ...config.settings, ...settings }, version: config.version + 1 }',
        'Return the updated config after a successful update'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

let config = { id: 1, settings: { theme: 'dark', lang: 'en' }, version: 0 };

app.get('/config', (req, res) => res.json(config));

app.put('/config', (req, res) => {
  const { settings, version } = req.body || {};
  if (version === undefined || version === null) return res.status(400).json({ error: 'version required' });
  if (version !== config.version) return res.status(409).json({ error: 'Conflict', currentVersion: config.version });
  config = { ...config, settings: { ...config.settings, ...settings }, version: config.version + 1 };
  res.json(config);
});

app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'GET /config returns config with version', code: `const r=__request('GET','/config'); if(r.status!==200) throw new Error('status: '+r.status); if(typeof r.body.version!=='number') throw new Error('no version field: '+JSON.stringify(r.body));` },
        { description: 'PUT /config with correct version succeeds and increments version', code: `const g=__request('GET','/config'); const r=__request('PUT','/config',{body:{settings:{theme:'light'},version:g.body.version}}); if(r.status!==200) throw new Error('status: '+r.status); if(r.body.version!==g.body.version+1) throw new Error('version not incremented: '+r.body.version);` },
        { description: 'PUT /config with wrong version returns 409', code: `const r=__request('PUT','/config',{body:{settings:{},version:999}}); if(r.status!==409) throw new Error('should 409: '+r.status); if(r.body.error!=='Conflict') throw new Error('error msg: '+r.body.error);` },
        { description: 'PUT /config without version returns 400', code: `const r=__request('PUT','/config',{body:{settings:{}}}); if(r.status!==400) throw new Error('should 400: '+r.status);` },
        { description: '409 response includes currentVersion', code: `const g=__request('GET','/config'); const r=__request('PUT','/config',{body:{settings:{},version:g.body.version+10}}); if(typeof r.body.currentVersion!=='number') throw new Error('no currentVersion: '+JSON.stringify(r.body));` }
      ]
    },

    // ─── ex-12-5 ─────────────────────────────────────────────
    {
      id: 'ex-12-5', order: 5,
      title: 'Batch Create & Upsert',
      description: 'Inserting 1000 records one at a time over HTTP is 1000 round trips. Batch operations collapse that to one. Upsert ("update if exists, create if not") is the pattern that keeps sync operations idempotent.',
      instructions: `Implement batch endpoints for a \`/products\` resource.

**\`POST /products/batch\`** — create multiple products at once:
- Body: \`{ items: [{ name, price, sku }] }\`
- Creates all items; each gets an auto-incremented \`id\`
- Returns \`{ created: N, items: [...createdProducts] }\`
- If \`items\` is missing or empty array → 400 \`{ error: "items array required" }\`

**\`PUT /products/upsert\`** — upsert by \`sku\` (unique key):
- Body: \`{ items: [{ sku, name, price }] }\`
- For each item: if a product with that \`sku\` exists → update name/price; else create new
- Returns \`{ updated: N, created: N, items: [...] }\``,
      initialCode: `const express = require('express');
const app = express();
app.use(express.json());

const products = [];
let nextId = 1;

app.post('/products/batch', (req, res) => {
  const { items } = req.body || {};
  // Validate items, create all, return summary
});

app.put('/products/upsert', (req, res) => {
  const { items } = req.body || {};
  // Upsert by sku, return { updated, created, items }
});

app.get('/products', (req, res) => res.json(products));

app.listen(3000);`,
      hints: [
        'Batch create: if(!items||items.length===0) return res.status(400).json({error:"items array required"})',
        'Batch create: const created = items.map(item => { const p={id:nextId++,...item}; products.push(p); return p; })',
        'Upsert: for each item, find existing = products.find(p=>p.sku===item.sku); if found, update; else create',
        'Track updated/created counts: let updated=0, created=0; then count in loop'
      ],
      solution: `const express = require('express');
const app = express();
app.use(express.json());

const products = [];
let nextId = 1;

app.post('/products/batch', (req, res) => {
  const { items } = req.body || {};
  if (!items || items.length === 0) return res.status(400).json({ error: 'items array required' });
  const created = items.map(item => { const p = { id: nextId++, ...item }; products.push(p); return p; });
  res.status(201).json({ created: created.length, items: created });
});

app.put('/products/upsert', (req, res) => {
  const { items } = req.body || {};
  if (!items || items.length === 0) return res.status(400).json({ error: 'items array required' });
  let updatedCount = 0, createdCount = 0;
  const result = items.map(item => {
    const existing = products.find(p => p.sku === item.sku);
    if (existing) { Object.assign(existing, item); updatedCount++; return existing; }
    const newProd = { id: nextId++, ...item }; products.push(newProd); createdCount++; return newProd;
  });
  res.json({ updated: updatedCount, created: createdCount, items: result });
});

app.get('/products', (req, res) => res.json(products));
app.listen(3000);`,
      testMode: 'sync',
      sandboxSetup: MOCK_EXPRESS_SETUP,
      tests: [
        { description: 'POST /products/batch creates multiple products', code: `const r=__request('POST','/products/batch',{body:{items:[{name:'A',price:1,sku:'SKU-A'},{name:'B',price:2,sku:'SKU-B'}]}}); if(r.status!==201) throw new Error('status: '+r.status); if(r.body.created!==2) throw new Error('created count: '+r.body.created);` },
        { description: 'POST /products/batch returns 400 for empty items', code: `const r=__request('POST','/products/batch',{body:{items:[]}}); if(r.status!==400) throw new Error('status: '+r.status);` },
        { description: 'POST /products/batch returns 400 when items missing', code: `const r=__request('POST','/products/batch',{body:{}}); if(r.status!==400) throw new Error('status: '+r.status);` },
        { description: 'PUT /products/upsert creates new products', code: `const r=__request('PUT','/products/upsert',{body:{items:[{sku:'NEW-1',name:'New',price:5}]}}); if(r.body.created!==1||r.body.updated!==0) throw new Error(JSON.stringify(r.body));` },
        { description: 'PUT /products/upsert updates existing by sku', code: `__request('POST','/products/batch',{body:{items:[{name:'Old',price:1,sku:'UPSERT-X'}]}}); const r=__request('PUT','/products/upsert',{body:{items:[{sku:'UPSERT-X',name:'New',price:99}]}}); if(r.body.updated!==1||r.body.created!==0) throw new Error(JSON.stringify(r.body)); if(r.body.items[0].name!=='New') throw new Error('name not updated: '+r.body.items[0].name);` }
      ]
    }
  ]
};
