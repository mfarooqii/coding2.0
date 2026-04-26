'use strict';
/**
 * Express Chapter 6 — API Design
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'ex-ch-6', order: 6,
      title: 'API Design Excellence',
      description: 'Good API design is a superpower. Learn validation, consistent error shapes, pagination, filtering, and response shaping — the patterns that make APIs a joy to use.',
      exercises: [
        {
          id: 'ex-6-1', order: 1,
          title: 'Input Validation Middleware',
          description: 'Never trust client input. A validate() middleware factory lets you declare field rules declaratively and reject bad requests before they touch your business logic.',
          instructions: `Build a \`validate(schema)\` middleware factory where schema is an object like:
\`\`\`js
{ name: { required: true, type: 'string', minLength: 1, maxLength: 100 },
  age:  { required: false, type: 'number', min: 0, max: 150 } }
\`\`\`

The middleware should:
1. For each field in schema: check required, type (\`typeof\`), minLength/maxLength (strings), min/max (numbers)
2. Collect ALL field errors into an array \`[{ field, message }]\`
3. If errors exist: return 400 \`{ error: 'Validation failed', details: [...errors] }\`
4. If valid: set \`req.validated = <only the fields in schema>\`, call \`next()\`

Apply it to \`POST /users\` with schema \`{ name: { required: true, type: 'string', minLength: 2, maxLength: 50 }, email: { required: true, type: 'string' }, age: { required: false, type: 'number', min: 13 } }\`.`,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function validate(schema) {
  return (req, res, next) => {
    const errors = [];
    const body = req.body || {};

    for (const [field, rules] of Object.entries(schema)) {
      const value = body[field];
      // Check required
      // Check type
      // Check minLength/maxLength for strings
      // Check min/max for numbers
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    req.validated = {};
    Object.keys(schema).forEach(f => { if (body[f] !== undefined) req.validated[f] = body[f]; });
    next();
  };
}

const userSchema = {
  name:  { required: true, type: 'string', minLength: 2, maxLength: 50 },
  email: { required: true, type: 'string' },
  age:   { required: false, type: 'number', min: 13 }
};

app.post('/users', validate(userSchema), (req, res) => {
  res.status(201).json({ created: req.validated });
});

app.listen(3000);`,
          hints: [
            'Required check: if (rules.required && (value === undefined || value === null || value === \'\')) errors.push({ field, message: field + \' is required\' })',
            'Type check: if (value !== undefined && typeof value !== rules.type) errors.push(...)',
            'minLength: if (typeof value === \'string\' && rules.minLength && value.length < rules.minLength) errors.push(...)',
            'min/max for numbers: if (typeof value === \'number\' && rules.min !== undefined && value < rules.min) errors.push(...)',
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

function validate(schema) {
  return (req, res, next) => {
    const errors = [];
    const body = req.body || {};
    for (const [field, rules] of Object.entries(schema)) {
      const value = body[field];
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push({ field, message: field + ' is required' }); continue;
      }
      if (value === undefined || value === null) continue;
      if (typeof value !== rules.type) { errors.push({ field, message: field + ' must be a ' + rules.type }); continue; }
      if (typeof value === 'string') {
        if (rules.minLength && value.length < rules.minLength) errors.push({ field, message: field + ' min length is ' + rules.minLength });
        if (rules.maxLength && value.length > rules.maxLength) errors.push({ field, message: field + ' max length is ' + rules.maxLength });
      }
      if (typeof value === 'number') {
        if (rules.min !== undefined && value < rules.min) errors.push({ field, message: field + ' min is ' + rules.min });
        if (rules.max !== undefined && value > rules.max) errors.push({ field, message: field + ' max is ' + rules.max });
      }
    }
    if (errors.length > 0) return res.status(400).json({ error: 'Validation failed', details: errors });
    req.validated = {};
    Object.keys(schema).forEach(f => { if (body[f] !== undefined) req.validated[f] = body[f]; });
    next();
  };
}

const userSchema = {
  name:  { required: true, type: 'string', minLength: 2, maxLength: 50 },
  email: { required: true, type: 'string' },
  age:   { required: false, type: 'number', min: 13 }
};

app.post('/users', validate(userSchema), (req, res) => res.status(201).json({ created: req.validated }));
app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Valid input passes validation', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'a@x.com',age:25}}); if(r.status!==201) throw new Error('status: '+r.status); if(!r.body.created||r.body.created.name!=='Alice') throw new Error(JSON.stringify(r.body));` },
            { description: 'Missing required field returns 400 with field error', code: `const r=__request('POST','/users',{body:{name:'Bob'}}); if(r.status!==400) throw new Error('status: '+r.status); if(!r.body.details) throw new Error('no details'); const emailErr=r.body.details.find(e=>e.field==='email'); if(!emailErr) throw new Error('should have email error: '+JSON.stringify(r.body.details));` },
            { description: 'Wrong type returns 400', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'a@x.com',age:'not-a-number'}}); if(r.status!==400) throw new Error('status: '+r.status); if(!r.body.details.find(e=>e.field==='age')) throw new Error('should have age type error');` },
            { description: 'minLength violation returns 400', code: `const r=__request('POST','/users',{body:{name:'A',email:'a@x.com'}}); if(r.status!==400) throw new Error('status: '+r.status); if(!r.body.details.find(e=>e.field==='name')) throw new Error('should have name minLength error');` },
            { description: 'age below min returns 400', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'a@x.com',age:5}}); if(r.status!==400) throw new Error('status: '+r.status); if(!r.body.details.find(e=>e.field==='age')) throw new Error('should have age min error');` },
            { description: 'Optional field can be omitted', code: `const r=__request('POST','/users',{body:{name:'Alice',email:'a@x.com'}}); if(r.status!==201) throw new Error('optional age should be ok: '+r.status);` }
          ]
        },
        {
          id: 'ex-6-2', order: 2,
          title: 'Consistent Error Responses',
          description: 'Every error in your API should look the same. When error shapes are predictable, clients can handle them generically — no more "what keys does this error have again?".',
          instructions: `Build a production-grade error handling system:

1. \`createError(statusCode, message, details = null)\` — creates an Error object with \`.statusCode\`, \`.message\`, and \`.details\`
2. \`asyncHandler(fn)\` — wraps an async route handler, catches rejected promises and passes them to \`next(err)\`
3. \`errorHandler\` — a 4-param Express error middleware that always responds with:
   \`{ error: err.message, code: err.statusCode || 500, details: err.details || null }\`
4. Wire up these routes and the error handler:
   - \`GET /users/:id\` — if id === '999', throw a createError(404, 'User not found'); otherwise return \`{ id, name: 'User '+id }\`
   - \`GET /crash\` — throws a plain Error('Something went wrong') (should become a 500)`,
          initialCode: `const express = require('express');
const app = express();

function createError(statusCode, message, details = null) {
}

function asyncHandler(fn) {
  return (req, res, next) => {
    // Wrap fn, catch errors, pass to next
  };
}

const errorHandler = (err, req, res, next) => {
  // Always same shape: { error, code, details }
};

app.get('/users/:id', asyncHandler(async (req, res) => {
  // Throw createError(404,...) for id 999, else return user
}));

app.get('/crash', asyncHandler(async (req, res) => {
  throw new Error('Something went wrong');
}));

app.use(errorHandler);
app.listen(3000);`,
          hints: [
            'createError: const e = new Error(message); e.statusCode = statusCode; e.details = details; return e',
            'asyncHandler: return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)',
            'errorHandler: res.status(err.statusCode || 500).json({ error: err.message || \'Internal Server Error\', code: err.statusCode || 500, details: err.details || null })',
          ],
          solution: `const express = require('express');
const app = express();

function createError(statusCode, message, details = null) {
  const e = new Error(message);
  e.statusCode = statusCode;
  e.details = details;
  return e;
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const errorHandler = (err, req, res, next) => {
  const code = err.statusCode || 500;
  res.status(code).json({ error: err.message || 'Internal Server Error', code, details: err.details || null });
};

app.get('/users/:id', asyncHandler(async (req, res) => {
  if (req.params.id === '999') throw createError(404, 'User not found');
  res.json({ id: req.params.id, name: 'User ' + req.params.id });
}));

app.get('/crash', asyncHandler(async (req, res) => {
  throw new Error('Something went wrong');
}));

app.use(errorHandler);
app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /users/:id returns user for valid id', code: `const r=await __requestAsync('GET','/users/42'); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.name) throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /users/999 returns 404 error shape', code: `const r=await __requestAsync('GET','/users/999'); if(r.status!==404) throw new Error('status: '+r.status); if(!r.body.error) throw new Error('no error key'); if(r.body.code!==404) throw new Error('code: '+r.body.code);` },
            { description: 'GET /crash returns 500 with error shape', code: `const r=await __requestAsync('GET','/crash'); if(r.status!==500) throw new Error('status: '+r.status); if(r.body.code!==500) throw new Error('code: '+r.body.code); if(!r.body.error) throw new Error('no error message');` },
            { description: 'createError attaches statusCode and details', code: `const e=createError(422,'Unprocessable',['bad field']); if(e.statusCode!==422) throw new Error('statusCode: '+e.statusCode); if(e.message!=='Unprocessable') throw new Error('message: '+e.message); if(!Array.isArray(e.details)) throw new Error('details: '+e.details);` }
          ]
        },
        {
          id: 'ex-6-3', order: 3,
          title: 'Pagination Pattern',
          description: 'Never return unlimited records. Pagination is non-negotiable in production — it protects your DB, your network, and your users. Build it right once and reuse it everywhere.',
          instructions: `Build a paginated API endpoint:

1. \`paginate(items, page, limit)\` — helper that returns:
   \`{ data: <sliced items>, pagination: { page, limit, total, totalPages, hasNext, hasPrev } }\`
2. \`GET /posts\` — query params \`page\` (default 1) and \`limit\` (default 5, max 20). Returns paginated results from the POSTS array.

Seed data — put this in your code:
\`\`\`js
const POSTS = Array.from({ length: 23 }, (_, i) => ({ id: i+1, title: 'Post ' + (i+1) }));
\`\`\``,
          initialCode: `const express = require('express');
const app = express();

const POSTS = Array.from({ length: 23 }, (_, i) => ({ id: i+1, title: 'Post ' + (i+1) }));

function paginate(items, page, limit) {
  // Slice items, return { data, pagination }
}

app.get('/posts', (req, res) => {
  let page = parseInt(req.query.page) || 1;
  let limit = parseInt(req.query.limit) || 5;
  // Enforce max limit of 20
  // Use paginate() and return result
});

app.listen(3000);`,
          hints: [
            'paginate: const total = items.length; const totalPages = Math.ceil(total / limit)',
            'Slice: const data = items.slice((page-1)*limit, page*limit)',
            'hasNext: page < totalPages; hasPrev: page > 1',
            'Enforce max limit: limit = Math.min(limit, 20)',
          ],
          solution: `const express = require('express');
const app = express();

const POSTS = Array.from({ length: 23 }, (_, i) => ({ id: i+1, title: 'Post ' + (i+1) }));

function paginate(items, page, limit) {
  const total = items.length;
  const totalPages = Math.ceil(total / limit);
  const data = items.slice((page - 1) * limit, page * limit);
  return { data, pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
}

app.get('/posts', (req, res) => {
  let page = parseInt(req.query.page) || 1;
  let limit = Math.min(parseInt(req.query.limit) || 5, 20);
  if (page < 1) page = 1;
  res.json(paginate(POSTS, page, limit));
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Default pagination returns first page', code: `const r=__request('GET','/posts'); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.data||!Array.isArray(r.body.data)) throw new Error('no data array'); if(r.body.data.length!==5) throw new Error('default limit 5, got '+r.body.data.length);` },
            { description: 'Pagination metadata is correct', code: `const r=__request('GET','/posts',{query:{page:'1',limit:'5'}}); const p=r.body.pagination; if(!p) throw new Error('no pagination key'); if(p.total!==23) throw new Error('total: '+p.total); if(p.totalPages!==5) throw new Error('totalPages: '+p.totalPages); if(p.hasNext!==true) throw new Error('hasNext should be true'); if(p.hasPrev!==false) throw new Error('hasPrev should be false on page 1');` },
            { description: 'Page 2 has correct items', code: `const r=__request('GET','/posts',{query:{page:'2',limit:'5'}}); if(r.body.data[0].id!==6) throw new Error('page 2 first id: '+r.body.data[0].id); if(r.body.pagination.hasPrev!==true) throw new Error('page 2 hasPrev should be true');` },
            { description: 'Last page has remaining items', code: `const r=__request('GET','/posts',{query:{page:'5',limit:'5'}}); if(r.body.data.length!==3) throw new Error('last page: '+r.body.data.length); if(r.body.pagination.hasNext!==false) throw new Error('last page hasNext should be false');` },
            { description: 'Max limit enforced at 20', code: `const r=__request('GET','/posts',{query:{limit:'100'}}); if(r.body.pagination.limit>20) throw new Error('limit exceeds 20: '+r.body.pagination.limit);` }
          ]
        },
        {
          id: 'ex-6-4', order: 4,
          title: 'Query Filtering & Sorting',
          description: 'Real APIs let clients filter and sort data. Build a composable filter/sort system that reads from query params and applies them to an in-memory dataset.',
          instructions: `Build \`GET /products\` that supports filtering and sorting via query params:

- \`category\` — filter by exact match on product.category
- \`minPrice\`, \`maxPrice\` — filter by numeric range on product.price
- \`sort\` — sort field and direction: \`price:asc\`, \`price:desc\`, \`name:asc\` etc.
- \`search\` — case-insensitive substring match on product.name

Seed data:
\`\`\`js
const PRODUCTS = [
  {id:1,name:'Laptop',category:'electronics',price:999},
  {id:2,name:'Phone',category:'electronics',price:599},
  {id:3,name:'Desk',category:'furniture',price:299},
  {id:4,name:'Chair',category:'furniture',price:199},
  {id:5,name:'Headphones',category:'electronics',price:149},
];
\`\`\``,
          initialCode: `const express = require('express');
const app = express();

const PRODUCTS = [
  {id:1,name:'Laptop',category:'electronics',price:999},
  {id:2,name:'Phone',category:'electronics',price:599},
  {id:3,name:'Desk',category:'furniture',price:299},
  {id:4,name:'Chair',category:'furniture',price:199},
  {id:5,name:'Headphones',category:'electronics',price:149},
];

app.get('/products', (req, res) => {
  let results = [...PRODUCTS];
  const { category, minPrice, maxPrice, sort, search } = req.query;

  // Filter by category (exact match)
  // Filter by minPrice / maxPrice (parse to number)
  // Filter by search (case-insensitive name match)
  // Sort by sort param ("field:direction")

  res.json({ data: results, count: results.length });
});

app.listen(3000);`,
          hints: [
            'category filter: if (category) results = results.filter(p => p.category === category)',
            'price range: if (minPrice) results = results.filter(p => p.price >= parseFloat(minPrice))',
            'search: if (search) results = results.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))',
            'sort: const [field, dir] = sort.split(\':\'); results.sort((a,b) => dir===\'desc\' ? b[field]-a[field] : a[field]-b[field])',
          ],
          solution: `const express = require('express');
const app = express();

const PRODUCTS = [
  {id:1,name:'Laptop',category:'electronics',price:999},
  {id:2,name:'Phone',category:'electronics',price:599},
  {id:3,name:'Desk',category:'furniture',price:299},
  {id:4,name:'Chair',category:'furniture',price:199},
  {id:5,name:'Headphones',category:'electronics',price:149},
];

app.get('/products', (req, res) => {
  let results = [...PRODUCTS];
  const { category, minPrice, maxPrice, sort, search } = req.query;
  if (category) results = results.filter(p => p.category === category);
  if (minPrice) results = results.filter(p => p.price >= parseFloat(minPrice));
  if (maxPrice) results = results.filter(p => p.price <= parseFloat(maxPrice));
  if (search) results = results.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  if (sort) {
    const [field, dir] = sort.split(':');
    results.sort((a, b) => {
      const av = a[field], bv = b[field];
      if (typeof av === 'string') return dir === 'desc' ? bv.localeCompare(av) : av.localeCompare(bv);
      return dir === 'desc' ? bv - av : av - bv;
    });
  }
  res.json({ data: results, count: results.length });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'No filters returns all products', code: `const r=__request('GET','/products'); if(r.body.count!==5) throw new Error('count: '+r.body.count);` },
            { description: 'Filter by category', code: `const r=__request('GET','/products',{query:{category:'furniture'}}); if(r.body.count!==2) throw new Error('furniture count: '+r.body.count); if(r.body.data.some(p=>p.category!=='furniture')) throw new Error('wrong category in results');` },
            { description: 'Filter by price range', code: `const r=__request('GET','/products',{query:{minPrice:'200',maxPrice:'700'}}); if(r.body.data.some(p=>p.price<200||p.price>700)) throw new Error('price range wrong: '+r.body.data.map(p=>p.price).join(','));` },
            { description: 'Search by name (case insensitive)', code: `const r=__request('GET','/products',{query:{search:'lap'}}); if(r.body.count!==1) throw new Error('search count: '+r.body.count); if(r.body.data[0].name!=='Laptop') throw new Error('wrong result: '+r.body.data[0].name);` },
            { description: 'Sort by price ascending', code: `const r=__request('GET','/products',{query:{sort:'price:asc'}}); const prices=r.body.data.map(p=>p.price); for(let i=1;i<prices.length;i++) if(prices[i]<prices[i-1]) throw new Error('not sorted asc: '+prices);` },
            { description: 'Combine filter and sort', code: `const r=__request('GET','/products',{query:{category:'electronics',sort:'price:desc'}}); if(r.body.data[0].name!=='Laptop') throw new Error('highest price electronics: '+r.body.data[0].name);` }
          ]
        },
        {
          id: 'ex-6-5', order: 5,
          title: 'Response Serializers',
          description: 'Your database models contain sensitive fields (password hashes, internal IDs, audit timestamps). Serializers ensure you never accidentally leak them — and give every API response a consistent shape.',
          instructions: `Build a serializer system:

1. \`createSerializer(allowedFields)\` — returns \`{ serialize(item), serializeMany(items) }\`. Only the keys in \`allowedFields\` are included in output.
2. Create \`userSerializer\` with fields \`['id', 'email', 'role', 'createdAt']\` (no passwordHash!)
3. Create \`postSerializer\` with fields \`['id', 'title', 'content', 'authorId', 'createdAt']\`
4. Use them in:
   - \`GET /users\` — returns serializeMany (from USER_DB)
   - \`GET /users/:id\` — returns serialize (404 if not found)
   - \`GET /posts\` — returns serializeMany (from POST_DB)

Seed data is provided in initialCode.`,
          initialCode: `const express = require('express');
const app = express();

const USER_DB = [
  {id:1, email:'alice@x.com', role:'admin', passwordHash:'$2b$12$hash', createdAt:'2024-01-01'},
  {id:2, email:'bob@x.com', role:'user', passwordHash:'$2b$12$hash2', createdAt:'2024-01-02'},
];
const POST_DB = [
  {id:1, title:'Hello World', content:'First post', authorId:1, internal:'secret', createdAt:'2024-01-03'},
];

function createSerializer(allowedFields) {
  // Return { serialize(item), serializeMany(items) }
}

const userSerializer = createSerializer(['id', 'email', 'role', 'createdAt']);
const postSerializer = createSerializer(['id', 'title', 'content', 'authorId', 'createdAt']);

app.get('/users', (req, res) => {
  res.json(userSerializer.serializeMany(USER_DB));
});

app.get('/users/:id', (req, res) => {
  const user = USER_DB.find(u => u.id === parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(userSerializer.serialize(user));
});

app.get('/posts', (req, res) => {
  res.json(postSerializer.serializeMany(POST_DB));
});

app.listen(3000);`,
          hints: [
            'createSerializer: const serialize = (item) => { const out = {}; allowedFields.forEach(f => { if (f in item) out[f] = item[f]; }); return out; }',
            'serializeMany: just items.map(serialize) — or items.map(item => serialize(item))',
            'Use pick-by-allowlist: never whitelist by removing fields — always whitelist by including fields',
          ],
          solution: `const express = require('express');
const app = express();

const USER_DB = [
  {id:1, email:'alice@x.com', role:'admin', passwordHash:'$2b$12$hash', createdAt:'2024-01-01'},
  {id:2, email:'bob@x.com', role:'user', passwordHash:'$2b$12$hash2', createdAt:'2024-01-02'},
];
const POST_DB = [
  {id:1, title:'Hello World', content:'First post', authorId:1, internal:'secret', createdAt:'2024-01-03'},
];

function createSerializer(allowedFields) {
  const serialize = (item) => {
    const out = {};
    allowedFields.forEach(f => { if (f in item) out[f] = item[f]; });
    return out;
  };
  return { serialize, serializeMany: (items) => items.map(serialize) };
}

const userSerializer = createSerializer(['id', 'email', 'role', 'createdAt']);
const postSerializer = createSerializer(['id', 'title', 'content', 'authorId', 'createdAt']);

app.get('/users', (req, res) => res.json(userSerializer.serializeMany(USER_DB)));
app.get('/users/:id', (req, res) => {
  const user = USER_DB.find(u => u.id === parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(userSerializer.serialize(user));
});
app.get('/posts', (req, res) => res.json(postSerializer.serializeMany(POST_DB)));
app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Users list strips passwordHash', code: `const r=__request('GET','/users'); if(!Array.isArray(r.body)) throw new Error('should be array'); if(r.body[0].passwordHash!==undefined) throw new Error('passwordHash should be stripped'); if(!r.body[0].email) throw new Error('email should be present');` },
            { description: 'Single user strips passwordHash', code: `const r=__request('GET','/users/1'); if(r.body.passwordHash!==undefined) throw new Error('passwordHash leaked'); if(r.body.email!=='alice@x.com') throw new Error('email: '+r.body.email);` },
            { description: '404 for unknown user', code: `const r=__request('GET','/users/999'); if(r.status!==404) throw new Error('status: '+r.status);` },
            { description: 'Posts strip internal field', code: `const r=__request('GET','/posts'); if(r.body[0].internal!==undefined) throw new Error('internal field leaked'); if(r.body[0].title!=='Hello World') throw new Error('title: '+r.body[0].title);` }
          ]
        }
      ]
    };
