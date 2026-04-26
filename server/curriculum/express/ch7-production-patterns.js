'use strict';
/**
 * Express Chapter 7 — Production Patterns
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
      id: 'ex-ch-7', order: 7,
      title: 'Production Patterns',
      description: 'The patterns that separate hobby apps from production systems: request IDs, CORS, health checks, config management, and rock-solid error handling.',
      exercises: [
        {
          id: 'ex-7-1', order: 1,
          title: 'Request ID Middleware',
          description: 'Every request in production should carry a unique ID — it\'s how you correlate logs, trace bugs across microservices, and give support a reference to look up.',
          instructions: `Build a request ID middleware system:

1. \`requestId\` — middleware that generates a unique ID (use \`Math.random().toString(36).slice(2,10) + Date.now().toString(36)\`), attaches to \`req.id\`, and sets response header \`X-Request-Id\`.
2. Apply \`requestId\` globally.
3. Routes:
   - \`GET /ping\` — returns \`{ requestId: req.id, message: 'pong' }\`
   - \`GET /users\` — returns \`{ requestId: req.id, users: [] }\`
4. Each request should get a DIFFERENT ID.`,
          initialCode: `const express = require('express');
const app = express();

function requestId(req, res, next) {
  // Generate ID, attach to req.id, set X-Request-Id header
  next();
}

app.use(requestId);

app.get('/ping', (req, res) => {
  res.json({ requestId: req.id, message: 'pong' });
});

app.get('/users', (req, res) => {
  res.json({ requestId: req.id, users: [] });
});

app.listen(3000);`,
          hints: [
            'req.id = Math.random().toString(36).slice(2,10) + Date.now().toString(36)',
            'res.set(\'X-Request-Id\', req.id) — set the header before calling next()',
            'The ID must be generated fresh per request (inside the middleware function, not outside it)',
          ],
          solution: `const express = require('express');
const app = express();

function requestId(req, res, next) {
  req.id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  res.set('X-Request-Id', req.id);
  next();
}

app.use(requestId);

app.get('/ping', (req, res) => res.json({ requestId: req.id, message: 'pong' }));
app.get('/users', (req, res) => res.json({ requestId: req.id, users: [] }));

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /ping has requestId in body', code: `const r=__request('GET','/ping'); if(!r.body.requestId) throw new Error('no requestId in body: '+JSON.stringify(r.body)); if(r.body.message!=='pong') throw new Error('message: '+r.body.message);` },
            { description: 'X-Request-Id header is set', code: `const r=__request('GET','/ping'); if(!r.headers||!r.headers['x-request-id']) throw new Error('X-Request-Id header missing; headers: '+JSON.stringify(r.headers));` },
            { description: 'Each request gets a unique ID', code: `const r1=__request('GET','/ping'); const r2=__request('GET','/ping'); if(r1.body.requestId===r2.body.requestId) throw new Error('IDs should be unique, both got: '+r1.body.requestId);` },
            { description: 'GET /users also has requestId', code: `const r=__request('GET','/users'); if(!r.body.requestId) throw new Error('no requestId on /users');` }
          ]
        },
        {
          id: 'ex-7-2', order: 2,
          title: 'CORS Configuration',
          description: 'CORS (Cross-Origin Resource Sharing) is the browser mechanism that controls which domains can call your API. Get it wrong and your frontend can\'t talk to your API. Get it too permissive and you\'re vulnerable to CSRF.',
          instructions: `Build a \`cors(options)\` middleware factory:

Options: \`{ origin: string | string[] | '*', methods: string[], credentials: boolean }\`

The middleware must:
1. Check the request's \`Origin\` header against the allowed origins. If \`origin: '*'\`, allow all. If an array, check inclusion.
2. If allowed: set \`Access-Control-Allow-Origin\`, \`Access-Control-Allow-Methods\`, and \`Access-Control-Allow-Credentials\` (only if true) headers.
3. If an HTTP OPTIONS preflight: respond 204 with no body (don't call next).
4. If origin not allowed: respond 403 \`{ error: 'Origin not allowed' }\`.

Apply \`cors({ origin: ['https://myapp.com', 'http://localhost:3000'], methods: ['GET','POST'], credentials: true })\` globally and add a \`GET /data\` route.`,
          initialCode: `const express = require('express');
const app = express();

function cors(options) {
  const { origin, methods = ['GET'], credentials = false } = options;
  return (req, res, next) => {
    const requestOrigin = req.headers.origin;
    // Check if origin is allowed
    // Set CORS headers
    // Handle OPTIONS preflight
    // If not allowed, return 403
  };
}

app.use(cors({
  origin: ['https://myapp.com', 'http://localhost:3000'],
  methods: ['GET', 'POST'],
  credentials: true
}));

app.get('/data', (req, res) => {
  res.json({ data: 'hello' });
});

app.listen(3000);`,
          hints: [
            'Check allowed: const allowed = origin === \'*\' || (Array.isArray(origin) ? origin.includes(requestOrigin) : origin === requestOrigin)',
            'If requestOrigin is undefined (non-browser request), you may choose to allow or block — for this exercise allow it (next())',
            'Set header: res.set(\'Access-Control-Allow-Origin\', requestOrigin || \'*\')',
            'Preflight: if (req.method === \'OPTIONS\') return res.status(204).send()',
          ],
          solution: `const express = require('express');
const app = express();

function cors(options) {
  const { origin, methods = ['GET'], credentials = false } = options;
  return (req, res, next) => {
    const requestOrigin = req.headers.origin;
    if (!requestOrigin) return next();
    const allowed = origin === '*' || (Array.isArray(origin) ? origin.includes(requestOrigin) : origin === requestOrigin);
    if (!allowed) return res.status(403).json({ error: 'Origin not allowed' });
    res.set('Access-Control-Allow-Origin', requestOrigin);
    res.set('Access-Control-Allow-Methods', methods.join(', '));
    if (credentials) res.set('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') return res.status(204).send();
    next();
  };
}

app.use(cors({ origin: ['https://myapp.com', 'http://localhost:3000'], methods: ['GET', 'POST'], credentials: true }));
app.get('/data', (req, res) => res.json({ data: 'hello' }));
app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Allowed origin gets CORS headers', code: `const r=__request('GET','/data',{headers:{origin:'https://myapp.com'}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.headers||!r.headers['access-control-allow-origin']) throw new Error('CORS header missing; headers: '+JSON.stringify(r.headers));` },
            { description: 'Blocked origin gets 403', code: `const r=__request('GET','/data',{headers:{origin:'https://evil.com'}}); if(r.status!==403) throw new Error('should block evil.com, got: '+r.status);` },
            { description: 'OPTIONS preflight returns 204', code: `const r=__request('OPTIONS','/data',{headers:{origin:'https://myapp.com'}}); if(r.status!==204) throw new Error('preflight should be 204: '+r.status);` },
            { description: 'credentials header is set for allowed origin', code: `const r=__request('GET','/data',{headers:{origin:'http://localhost:3000'}}); if(!r.headers||r.headers['access-control-allow-credentials']!=='true') throw new Error('credentials header missing; headers: '+JSON.stringify(r.headers));` }
          ]
        },
        {
          id: 'ex-7-3', order: 3,
          title: 'Health Check Endpoints',
          description: 'Load balancers, Kubernetes, and monitoring tools all call /health to decide if your app is alive. A proper health check tells them exactly what\'s working and what\'s not.',
          instructions: `Build two health check endpoints:

1. \`GET /health\` — basic liveness check. Always returns 200:
   \`{ status: 'ok', uptime: process.uptime(), version: '1.0.0', env: process.env.NODE_ENV || 'development' }\`

2. \`GET /ready\` — readiness check. Simulates checking dependencies:
   - Call \`checkDatabase()\` (a sync function that returns \`true\` or throws)
   - Returns 200 \`{ status: 'ok', checks: { database: 'ok' } }\` if all pass
   - Returns 503 \`{ status: 'degraded', checks: { database: 'error: <message>' } }\` if any check fails

Implement \`checkDatabase()\` — a function that returns \`true\` by default. Provide it as a variable that can be overridden (so tests can make it throw).`,
          initialCode: `const express = require('express');
const app = express();

// Override this in tests to simulate failure
let checkDatabase = () => true;

app.get('/health', (req, res) => {
  // Return status, uptime, version, env
});

app.get('/ready', (req, res) => {
  // Run checks, return ok or degraded
});

app.listen(3000);`,
          hints: [
            'process.uptime() returns seconds since Node started — available in sandbox',
            'GET /health: always 200, just return the shape',
            'GET /ready: wrap checkDatabase() in try/catch. If it throws, checks.database = \'error: \' + e.message and status = \'degraded\', res.status(503)',
            'Expose checkDatabase so tests can override it: module-level let variable works; or window.__checkDatabase for sandbox testing',
          ],
          solution: `const express = require('express');
const app = express();

let checkDatabase = () => true;

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime ? process.uptime() : 0, version: '1.0.0', env: 'development' });
});

app.get('/ready', (req, res) => {
  const checks = {};
  let healthy = true;
  try { checkDatabase(); checks.database = 'ok'; }
  catch(e) { checks.database = 'error: ' + e.message; healthy = false; }
  res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'degraded', checks });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /health returns 200 with status ok', code: `const r=__request('GET','/health'); if(r.status!==200) throw new Error('status: '+r.status); if(r.body.status!=='ok') throw new Error('body.status: '+r.body.status); if(!('version' in r.body)) throw new Error('no version');` },
            { description: 'GET /ready returns ok when DB is healthy', code: `const r=__request('GET','/ready'); if(r.status!==200) throw new Error('status: '+r.status); if(r.body.status!=='ok') throw new Error('body.status: '+r.body.status); if(r.body.checks.database!=='ok') throw new Error('checks.database: '+r.body.checks.database);` },
            { description: 'GET /ready returns 503 when DB fails', code: `checkDatabase=()=>{throw new Error('connection refused');}; const r=__request('GET','/ready'); checkDatabase=()=>true; if(r.status!==503) throw new Error('should 503 on DB failure: '+r.status); if(r.body.status!=='degraded') throw new Error('status: '+r.body.status); if(!r.body.checks.database.includes('error')) throw new Error('checks.database: '+r.body.checks.database);` }
          ]
        },
        {
          id: 'ex-7-4', order: 4,
          title: 'Config Management Pattern',
          description: 'Scattered process.env.X calls are a maintenance nightmare. A centralized config module gives you defaults, type coercion, required field validation, and a single place to look when something is misconfigured.',
          instructions: `Build \`createConfig(schema)\` where schema defines configuration rules:
\`\`\`js
const config = createConfig({
  PORT:        { default: 3000, type: 'number' },
  NODE_ENV:    { default: 'development', type: 'string' },
  JWT_SECRET:  { required: true, type: 'string' },
  DB_POOL_SIZE: { default: 10, type: 'number' },
});
\`\`\`

The function reads from \`process.env\`, applies rules:
- \`default\`: use if env var not set
- \`type\`: coerce the string value to 'number', 'boolean', or 'string'
- \`required\`: if true and no value (after defaults), throw \`Error("Config error: <KEY> is required")\`

Returns an object with all keys resolved.

In the sandbox, \`process.env\` is available. Test by manipulating \`process.env\` directly.`,
          initialCode: `function createConfig(schema) {
  const config = {};

  for (const [key, rules] of Object.entries(schema)) {
    let value = process.env[key];

    // Apply default if not set
    // Coerce type (string env var → number/boolean)
    // Throw if required and still missing

    config[key] = value;
  }

  return config;
}`,
          hints: [
            'Apply default: if (value === undefined || value === \'\') value = rules.default',
            'Type coercion: if (rules.type === \'number\') value = Number(value); if (rules.type === \'boolean\') value = value === \'true\' || value === true',
            'Required check: if (rules.required && (value === undefined || value === null || value === \'\')) throw new Error(\'Config error: \' + key + \' is required\')',
            'Coerce BEFORE required check — if default is set, it satisfies required',
          ],
          solution: `function createConfig(schema) {
  const config = {};
  for (const [key, rules] of Object.entries(schema)) {
    let value = process.env[key];
    if (value === undefined || value === '') value = rules.default;
    if (value !== undefined) {
      if (rules.type === 'number') value = Number(value);
      else if (rules.type === 'boolean') value = value === 'true' || value === true;
      else value = String(value);
    }
    if (rules.required && (value === undefined || value === null || value === '')) {
      throw new Error('Config error: ' + key + ' is required');
    }
    config[key] = value;
  }
  return config;
}`,
          testMode: 'sync',
          tests: [
            { description: 'Uses defaults when env var not set', code: `delete process.env.TEST_PORT; const c=createConfig({TEST_PORT:{default:4000,type:'number'}}); if(c.TEST_PORT!==4000) throw new Error('default: '+c.TEST_PORT);` },
            { description: 'Reads from process.env', code: `process.env.MY_SECRET='supersecret'; const c=createConfig({MY_SECRET:{required:true,type:'string'}}); if(c.MY_SECRET!=='supersecret') throw new Error('env: '+c.MY_SECRET); delete process.env.MY_SECRET;` },
            { description: 'Coerces string env var to number', code: `process.env.MY_PORT='8080'; const c=createConfig({MY_PORT:{type:'number',default:3000}}); if(typeof c.MY_PORT!=='number') throw new Error('should be number: '+typeof c.MY_PORT); if(c.MY_PORT!==8080) throw new Error('value: '+c.MY_PORT); delete process.env.MY_PORT;` },
            { description: 'Throws on missing required with no default', code: `delete process.env.MUST_HAVE; let threw=false; try{createConfig({MUST_HAVE:{required:true,type:'string'}});}catch(e){threw=true; if(!e.message.includes('MUST_HAVE')) throw new Error('wrong error: '+e.message);} if(!threw) throw new Error('should throw on missing required');` },
            { description: 'Default satisfies required', code: `delete process.env.WITH_DEFAULT; const c=createConfig({WITH_DEFAULT:{required:true,default:'fallback',type:'string'}}); if(c.WITH_DEFAULT!=='fallback') throw new Error('default: '+c.WITH_DEFAULT);` }
          ]
        },
        {
          id: 'ex-7-5', order: 5,
          title: 'Full Error Handling Chain',
          description: 'Production Express apps combine asyncHandler + custom errors + a global error handler into a seamless chain. Build it end-to-end and see how clean error handling can be.',
          instructions: `Build a complete API with proper error handling throughout:

1. \`createError(statusCode, message, details = null)\` — Error factory with statusCode and optional details
2. \`asyncHandler(fn)\` — wraps async route handlers, forwards any thrown error to next(err)
3. Global \`errorHandler\` — 4-param middleware responding with \`{ error, code, details, requestId: req.id || 'unknown' }\`
4. \`requestId\` middleware — sets req.id to a short random string
5. Routes:
   - \`GET /items\` — returns \`[{id:1,name:'Widget'}]\`
   - \`GET /items/:id\` — returns item or throws createError(404, 'Item not found') if id > 10
   - \`POST /items\` — validates body has \`name\` field; throws createError(400,'name is required',{field:'name'}) if missing; returns created item with status 201
   - \`GET /boom\` — throws a plain \`new Error('Unexpected failure')\` (should become 500)`,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function createError(statusCode, message, details = null) {
}

function asyncHandler(fn) {
}

function requestId(req, res, next) {
  req.id = Math.random().toString(36).slice(2, 8);
  next();
}

const errorHandler = (err, req, res, next) => {
  // Respond with { error, code, details, requestId }
};

app.use(requestId);

app.get('/items', asyncHandler(async (req, res) => {
  res.json([{ id: 1, name: 'Widget' }]);
}));

app.get('/items/:id', asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id);
  // Throw 404 if id > 10
  res.json({ id, name: 'Item ' + id });
}));

app.post('/items', asyncHandler(async (req, res) => {
  // Validate name, throw 400 if missing, return 201
}));

app.get('/boom', asyncHandler(async (req, res) => {
  throw new Error('Unexpected failure');
}));

app.use(errorHandler);
app.listen(3000);`,
          hints: [
            'createError: const e = new Error(message); e.statusCode = statusCode; e.details = details; return e',
            'asyncHandler: (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)',
            'errorHandler: const code = err.statusCode || 500; res.status(code).json({ error: err.message, code, details: err.details||null, requestId: req.id||\'unknown\' })',
            'POST /items: const {name} = req.body||{}; if(!name) throw createError(400,\'name is required\',{field:\'name\'}); res.status(201).json({id:2,name})',
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

function createError(statusCode, message, details = null) {
  const e = new Error(message);
  e.statusCode = statusCode;
  e.details = details;
  return e;
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function requestId(req, res, next) {
  req.id = Math.random().toString(36).slice(2, 8);
  next();
}

const errorHandler = (err, req, res, next) => {
  const code = err.statusCode || 500;
  res.status(code).json({ error: err.message || 'Internal Server Error', code, details: err.details || null, requestId: req.id || 'unknown' });
};

app.use(requestId);

app.get('/items', asyncHandler(async (req, res) => res.json([{ id: 1, name: 'Widget' }])));

app.get('/items/:id', asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id);
  if (id > 10) throw createError(404, 'Item not found');
  res.json({ id, name: 'Item ' + id });
}));

app.post('/items', asyncHandler(async (req, res) => {
  const { name } = req.body || {};
  if (!name) throw createError(400, 'name is required', { field: 'name' });
  res.status(201).json({ id: 2, name });
}));

app.get('/boom', asyncHandler(async (req, res) => { throw new Error('Unexpected failure'); }));

app.use(errorHandler);
app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /items returns item list', code: `const r=await __requestAsync('GET','/items'); if(r.status!==200) throw new Error('status: '+r.status); if(!Array.isArray(r.body)||r.body.length===0) throw new Error('should return array');` },
            { description: 'GET /items/:id returns item for valid id', code: `const r=await __requestAsync('GET','/items/5'); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.id) throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /items/:id returns 404 for id > 10', code: `const r=await __requestAsync('GET','/items/99'); if(r.status!==404) throw new Error('status: '+r.status); if(r.body.code!==404) throw new Error('code: '+r.body.code); if(!r.body.requestId) throw new Error('no requestId in error');` },
            { description: 'POST /items creates item when name provided', code: `const r=await __requestAsync('POST','/items',{body:{name:'Gadget'}}); if(r.status!==201) throw new Error('status: '+r.status); if(r.body.name!=='Gadget') throw new Error('name: '+r.body.name);` },
            { description: 'POST /items returns 400 when name missing', code: `const r=await __requestAsync('POST','/items',{body:{}}); if(r.status!==400) throw new Error('status: '+r.status); if(r.body.details&&r.body.details.field!=='name') throw new Error('details: '+JSON.stringify(r.body.details));` },
            { description: 'GET /boom returns 500 with error shape', code: `const r=await __requestAsync('GET','/boom'); if(r.status!==500) throw new Error('status: '+r.status); if(r.body.code!==500) throw new Error('code: '+r.body.code); if(!r.body.error) throw new Error('no error message');` }
          ]
        }
      ]
    };
