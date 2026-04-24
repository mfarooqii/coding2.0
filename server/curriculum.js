// ============================================================
//  Full Curriculum – JavaScript Mastery & Express.js Mastery
//  Designed to train developers to senior level
// ============================================================

// New chapters (11–14) live in their own files for maintainability.
// They are merged into expressCourse at the bottom of this file.
const { NEW_CHAPTERS: EXPRESS_NEW_CHAPTERS } = require('./curriculum/express');

const MOCK_EXPRESS_SETUP = `
const __routes = {};
const __middleware = [];
const __domState = {};

function __expressFactory() {
  const app = {
    _isMockApp: true,
    use: function(pathOrFn) {
      const fn = arguments[arguments.length - 1];
      if (typeof pathOrFn === 'string' && fn && fn._isMockRouter) {
        // Mount router with prefix — Router('/'  at '/users') → '/users'
        const prefix = pathOrFn.endsWith('/') ? pathOrFn.slice(0, -1) : pathOrFn;
        Object.keys(fn._routes).forEach(key => {
          const sep = key.indexOf('|||');
          const m = key.slice(0, sep), p = key.slice(sep + 3);
          const full = (prefix && p === '/') ? prefix : prefix + p;
          __routes[m + '|||' + full] = fn._routes[key];
        });
      } else if (typeof pathOrFn === 'function') {
        __middleware.push(pathOrFn);
      } else if (typeof fn === 'function' && typeof pathOrFn === 'string') {
        __middleware.push(fn);
      }
      return app;
    },
    get:    function(p, ...h) { __routes['GET|||'+p]    = h; return app; },
    post:   function(p, ...h) { __routes['POST|||'+p]   = h; return app; },
    put:    function(p, ...h) { __routes['PUT|||'+p]    = h; return app; },
    delete: function(p, ...h) { __routes['DELETE|||'+p] = h; return app; },
    patch:  function(p, ...h) { __routes['PATCH|||'+p]  = h; return app; },
    listen: function(port, cb) { if (cb) cb(); return { close: function() {} }; }
  };
  return app;
}
__expressFactory.json = function() { return function(r,rs,n){ if(n)n(); }; };
__expressFactory.urlencoded = function() { return function(r,rs,n){ if(n)n(); }; };
__expressFactory.Router = function() {
  const r = { _isMockRouter: true, _routes: {} };
  r.get    = function(p,...h){ r._routes['GET|||'+p]    = h; return r; };
  r.post   = function(p,...h){ r._routes['POST|||'+p]   = h; return r; };
  r.put    = function(p,...h){ r._routes['PUT|||'+p]    = h; return r; };
  r.delete = function(p,...h){ r._routes['DELETE|||'+p] = h; return r; };
  r.patch  = function(p,...h){ r._routes['PATCH|||'+p]  = h; return r; };
  // Router.use('/prefix', subRouter) merges sub-router routes with prefix
  r.use = function(prefixOrSub, sub) {
    if (typeof prefixOrSub === 'string' && sub && sub._isMockRouter) {
      const prefix = prefixOrSub.endsWith('/') ? prefixOrSub.slice(0,-1) : prefixOrSub;
      Object.keys(sub._routes).forEach(key => {
        const sep = key.indexOf('|||');
        const m = key.slice(0, sep), p = key.slice(sep + 3);
        const full = (prefix && p === '/') ? prefix : prefix + p;
        r._routes[m + '|||' + full] = sub._routes[key];
      });
    }
    return r;
  };
  return r;
};
// ── Mock jsonwebtoken (uses btoa/atob from sandbox globals) ────────────────
const __jwtMock = {
  sign: function(payload, secret, options) {
    const h = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const expiresIn = options && options.expiresIn;
    const exp = expiresIn
      ? Math.floor(Date.now()/1000) + (
          typeof expiresIn === 'string'
            ? (expiresIn.endsWith('d') ? parseInt(expiresIn)*86400
              : expiresIn.endsWith('h') ? parseInt(expiresIn)*3600
              : expiresIn.endsWith('m') ? parseInt(expiresIn)*60
              : parseInt(expiresIn))
            : expiresIn)
      : Math.floor(Date.now()/1000) + 3600;
    const p = btoa(JSON.stringify(Object.assign({}, payload, { iat: Math.floor(Date.now()/1000), exp: exp })));
    const s = btoa(h + '.' + p + '.' + secret);
    return h + '.' + p + '.' + s;
  },
  verify: function(token, secret) {
    const parts = token.split('.');
    if (parts.length !== 3) { const e = new Error('jwt malformed'); e.name = 'JsonWebTokenError'; throw e; }
    const [h, p, s] = parts;
    if (btoa(h + '.' + p + '.' + secret) !== s) { const e = new Error('invalid signature'); e.name = 'JsonWebTokenError'; throw e; }
    const payload = JSON.parse(atob(p));
    if (payload.exp && Math.floor(Date.now()/1000) > payload.exp) { const e = new Error('jwt expired'); e.name = 'TokenExpiredError'; throw e; }
    return payload;
  },
  decode: function(token) {
    try { const parts = token.split('.'); return parts.length === 3 ? JSON.parse(atob(parts[1])) : null; } catch(e) { return null; }
  }
};
// ── Mock bcryptjs (async, deterministic: hash = "$2b$<rounds>$<btoa(pass)>") ─
const __bcryptMock = {
  hash: function(password, saltRounds) { return Promise.resolve('$2b$' + saltRounds + '$' + btoa(password)); },
  compare: function(password, hash) {
    const valid = hash.startsWith('$2b$') && hash.endsWith('$' + btoa(password));
    return Promise.resolve(valid);
  },
  hashSync: function(password, saltRounds) { return '$2b$' + saltRounds + '$' + btoa(password); },
  compareSync: function(password, hash) { return hash.startsWith('$2b$') && hash.endsWith('$' + btoa(password)); },
  genSalt: function(rounds) { return Promise.resolve('$2b$' + (rounds||12) + '$testsalt'); }
};
const require = function(mod) {
  if (mod === 'express') return __expressFactory;
  if (mod === 'path') return { join: (...a) => a.join('/'), resolve: (...a) => '/'+a.join('/') };
  if (mod === 'jsonwebtoken') return __jwtMock;
  if (mod === 'bcryptjs' || mod === 'bcrypt') return __bcryptMock;
  throw new Error('Module "' + mod + '" unavailable in sandbox. Supported: "express", "path", "jsonwebtoken", "bcryptjs".');
};

function __matchPath(pattern, actual) {
  const pp = pattern.split('/');
  const ap = actual.split('/');
  if (pp.length !== ap.length) return null;
  const params = {};
  for (let i = 0; i < pp.length; i++) {
    if (pp[i].startsWith(':')) params[pp[i].slice(1)] = decodeURIComponent(ap[i]);
    else if (pp[i] !== ap[i]) return null;
  }
  return params;
}

function __findRoute(method, path) {
  const key = method + '|||' + path;
  if (__routes[key]) return { handlers: __routes[key], params: {} };
  for (const k of Object.keys(__routes)) {
    const sep = k.indexOf('|||');
    if (k.slice(0, sep) !== method) continue;
    const params = __matchPath(k.slice(sep + 3), path);
    if (params !== null) return { handlers: __routes[k], params };
  }
  return null;
}

function __makeCtx(method, path, params, options) {
  const headers = (options && options.headers) || {};
  let body = null, status = 200;
  const _resHeaders = {};
  const res = {
    _status: 200,
    status: function(c) { this._status = c; return this; },
    json:   function(d) { body = d; status = this._status; return this; },
    send:   function(d) { body = d; status = this._status; return this; },
    set:    function(k, v) {
      if (typeof k === 'object') { Object.assign(_resHeaders, Object.fromEntries(Object.entries(k).map(([a,b])=>[a.toLowerCase(),b]))); }
      else if (k) { _resHeaders[k.toLowerCase()] = v; }
      return this;
    },
    header: function(k, v) { return this.set(k, v); },
    redirect: function(url) { status = 302; body = url; return this; },
    end:    function(d) { if (d !== undefined) body = d; status = this._status; return this; }
  };
  const req = {
    method, path, params,
    query:   (options && options.query)  || {},
    body:    (options && options.body)   || {},
    headers: headers,
    ip:      headers['x-forwarded-for'] || headers['x-real-ip'] || '127.0.0.1'
  };
  return { req, res, result: function() { return { status: status, body: body, headers: _resHeaders }; } };
}

// Synchronous request simulator.
// Runs full middleware + route handler chain. Skips 4-param (error) handlers in
// normal flow; on next(err) or a thrown error, hands off to the first error handler.
// Global middleware always runs first — even if no matching route (e.g. OPTIONS preflight).
function __request(method, path, options) {
  method = method.toUpperCase();
  const route = __findRoute(method, path);
  const ctx = __makeCtx(method, path, route ? route.params : {}, options);
  const fallback404 = function(req, res) { res.status(404).json({ error: 'No route: ' + method + ' ' + path }); };
  const routeHandlers = route ? route.handlers.filter(h => h.length < 4) : [fallback404];
  const normal = __middleware.filter(h => h.length < 4).concat(routeHandlers);
  const errors = __middleware.filter(h => h.length >= 4).concat(route ? route.handlers.filter(h => h.length >= 4) : []);
  let caught = null, i = 0;
  function next(err) {
    if (err) { caught = err; return; }
    if (i < normal.length) { const fn = normal[i++]; try { fn(ctx.req, ctx.res, next); } catch(e) { caught = e; } }
  }
  next();
  if (caught) {
    if (errors.length) { try { errors[0](caught, ctx.req, ctx.res, function(){}); } catch(_){} }
    else ctx.res.status(caught.statusCode || 500).json({ error: caught.message || String(caught) });
  }
  return ctx.result();
}

// Async request simulator — use for exercises that involve async route handlers
// (e.g. asyncHandler wrappers). Awaits each handler so Promise-based errors are
// caught and forwarded to error middleware correctly.
// Global middleware always runs first — even if no matching route.
async function __requestAsync(method, path, options) {
  method = method.toUpperCase();
  const route = __findRoute(method, path);
  const ctx = __makeCtx(method, path, route ? route.params : {}, options);
  const fallback404 = function(req, res) { res.status(404).json({ error: 'No route: ' + method + ' ' + path }); };
  const routeHandlers = route ? route.handlers.filter(h => h.length < 4) : [fallback404];
  const normal = __middleware.filter(h => h.length < 4).concat(routeHandlers);
  const errors = __middleware.filter(h => h.length >= 4).concat(route ? route.handlers.filter(h => h.length >= 4) : []);
  let caught = null;
  for (const fn of normal) {
    const out = await new Promise(function(resolve) {
      let done = false;
      const localNext = function(err) { if (done) return; done = true; resolve(err ? { err: err } : { next: true }); };
      let ret;
      try { ret = fn(ctx.req, ctx.res, localNext); }
      catch(e) { if (!done) { done = true; resolve({ err: e }); } return; }
      if (ret && typeof ret.then === 'function') {
        ret.then(function() { if (!done) { done = true; resolve({ ok: true }); } })
           .catch(function(e) { if (!done) { done = true; resolve({ err: e }); } });
      } else if (!done) {
        done = true; resolve({ ok: true });
      }
    });
    if (out.err) { caught = out.err; break; }
    if (out.ok) break; // handler responded without calling next()
    // out.next === true: continue to next handler
  }
  if (caught) {
    if (errors.length) { try { await Promise.resolve(errors[0](caught, ctx.req, ctx.res, function(){})); } catch(_){} }
    else ctx.res.status(caught.statusCode || 500).json({ error: caught.message || String(caught) });
  }
  return ctx.result();
}
`;

// ────────────────────────────────────────────────────────────
//  JAVASCRIPT MASTERY COURSE
// ────────────────────────────────────────────────────────────
const javascriptCourse = {
  id: 'javascript',
  title: 'JavaScript Mastery',
  description: 'Go from beginner to senior-level JavaScript. Master closures, async patterns, functional programming, OOP, and the modern JS ecosystem.',
  icon: '⚡',
  color: 'from-yellow-400 to-orange-500',
  chapters: [
    // ─── CHAPTER 1 ───────────────────────────────────────────
    {
      id: 'js-ch-1', order: 1,
      title: 'Variables, Types & Scope',
      description: 'The foundation of all JavaScript. Understand scope, mutability, and the type system.',
      exercises: [
        {
          id: 'js-1-1', order: 1,
          title: 'let, const & Block Scope',
          description: 'Understand when to use let vs const and how block scope prevents accidental reassignments.',
          instructions: `Declare the following:
1. A constant \`PI\` equal to 3.14159
2. A function \`circleArea(r)\` that returns the area of a circle (π × r²)
3. A function \`circleCircumference(r)\` that returns 2 × π × r
4. Demonstrate block scope: inside a block ({}), declare a \`blockVar\` with \`let\`. The variable must NOT be accessible outside that block (your code just needs to use let inside a block somewhere).`,
          initialCode: `// 1. Declare PI as a constant
const PI = // your value here

// 2. Circle area: πr²
function circleArea(r) {
  // your code
}

// 3. Circle circumference: 2πr
function circleCircumference(r) {
  // your code
}

// 4. Demonstrate block scope with let
{
  let blockVar = 'I only exist in this block';
  // blockVar is accessible here
}
// blockVar is NOT accessible here`,
          hints: [
            'const declares a variable that cannot be reassigned. PI = 3.14159 never changes.',
            'Area of circle = PI × r × r  (or PI * r ** 2)',
            'Circumference = 2 × PI × r',
            'Variables declared with let or const inside {} are not accessible outside that block. This is block scope.'
          ],
          solution: `const PI = 3.14159;

function circleArea(r) {
  return PI * r * r;
}

function circleCircumference(r) {
  return 2 * PI * r;
}

// Block scope demonstration
{
  let blockVar = 'I only exist in this block';
  console.log(blockVar); // accessible here
}
// blockVar is undefined outside the block`,
          testMode: 'sync',
          tests: [
            { description: 'PI is defined and equals 3.14159', code: `if (typeof PI === 'undefined') throw new Error('PI is not defined'); if (PI !== 3.14159) throw new Error('PI should be 3.14159, got ' + PI);` },
            { description: 'circleArea(5) ≈ 78.539', code: `if (typeof circleArea !== 'function') throw new Error('circleArea must be a function'); const r = circleArea(5); if (Math.abs(r - 78.53975) > 0.01) throw new Error('circleArea(5) should be ≈78.54, got ' + r);` },
            { description: 'circleArea(1) ≈ 3.14159', code: `const r = circleArea(1); if (Math.abs(r - 3.14159) > 0.001) throw new Error('circleArea(1) should be ≈3.14159, got ' + r);` },
            { description: 'circleCircumference(5) ≈ 31.4159', code: `if (typeof circleCircumference !== 'function') throw new Error('circleCircumference must be a function'); const c = circleCircumference(5); if (Math.abs(c - 31.4159) > 0.01) throw new Error('circleCircumference(5) ≈31.4159, got '+c);` },
          ]
        },
        {
          id: 'js-1-2', order: 2,
          title: 'Type System & typeof',
          description: 'JavaScript has 8 primitive types plus objects. Knowing how to detect and handle types is essential for robust code.',
          instructions: `Write a function \`describeValue(val)\` that returns a string describing the value:
- Numbers → \`"number: 42"\`
- Strings → \`"string: hello"\`
- Booleans → \`"boolean: true"\`
- null → \`"null"\`
- undefined → \`"undefined"\`
- Arrays → \`"array[3]"\` (where 3 is the length)
- Functions → \`"function"\`
- All other objects → \`"object"\`

Also write \`isNullish(val)\` that returns true for null or undefined.`,
          initialCode: `function describeValue(val) {
  // typeof null === 'object' (JS quirk!) – handle null first
  // Array.isArray() helps distinguish arrays from objects
  // typeof works for most primitives
}

function isNullish(val) {
  // null and undefined are "nullish"
}`,
          hints: [
            'Use typeof first, but remember typeof null === "object" – check null separately with val === null',
            'Use Array.isArray(val) to distinguish arrays from plain objects',
            'For arrays, return "array[" + val.length + "]"',
            'isNullish can use the nullish pattern: return val == null (which catches both null and undefined)'
          ],
          solution: `function describeValue(val) {
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  if (Array.isArray(val)) return 'array[' + val.length + ']';
  if (typeof val === 'object') return 'object';
  if (typeof val === 'function') return 'function';
  return typeof val + ': ' + val;
}

function isNullish(val) {
  return val == null; // == catches both null and undefined
}`,
          testMode: 'sync',
          tests: [
            { description: 'describeValue handles primitives', code: `if(describeValue(42)!=='number: 42') throw new Error('got '+describeValue(42)); if(describeValue('hi')!=='string: hi') throw new Error('got '+describeValue('hi')); if(describeValue(true)!=='boolean: true') throw new Error('got '+describeValue(true));` },
            { description: 'describeValue handles null and undefined', code: `if(describeValue(null)!=='null') throw new Error('null case failed'); if(describeValue(undefined)!=='undefined') throw new Error('undefined case failed');` },
            { description: 'describeValue handles arrays and objects', code: `if(describeValue([1,2,3])!=='array[3]') throw new Error('array case: got '+describeValue([1,2,3])); if(describeValue({})!=='object') throw new Error('object case failed'); if(describeValue(()=>{})!=='function') throw new Error('function case failed');` },
            { description: 'isNullish works correctly', code: `if(!isNullish(null)) throw new Error('null should be nullish'); if(!isNullish(undefined)) throw new Error('undefined should be nullish'); if(isNullish(0)) throw new Error('0 is not nullish'); if(isNullish('')) throw new Error('empty string is not nullish');` }
          ]
        },
        {
          id: 'js-1-3', order: 3,
          title: 'String Manipulation',
          description: 'Strings are everywhere. Master template literals, string methods, and common transformations.',
          instructions: `Write these utility functions:

1. \`capitalize(str)\` – capitalizes the first letter of each word: "hello world" → "Hello World"
2. \`toCamelCase(str)\` – converts kebab-case or snake_case to camelCase: "hello-world" or "hello_world" → "helloWorld"
3. \`truncate(str, maxLen, suffix='...')\` – if str is longer than maxLen, cut it and add suffix
4. \`countOccurrences(str, char)\` – counts how many times char appears in str`,
          initialCode: `// 1. Capitalize first letter of each word
function capitalize(str) {
}

// 2. Convert kebab-case / snake_case to camelCase
function toCamelCase(str) {
}

// 3. Truncate a string
function truncate(str, maxLen, suffix = '...') {
}

// 4. Count occurrences of a character
function countOccurrences(str, char) {
}`,
          hints: [
            'capitalize: split by space, then for each word do word[0].toUpperCase() + word.slice(1), then join back',
            'toCamelCase: split on - or _ (use regex /[-_]/), then capitalize all parts except the first, join with no separator',
            'truncate: if str.length <= maxLen return str, else return str.slice(0, maxLen - suffix.length) + suffix',
            'countOccurrences: use split(char).length - 1, or a loop counting matches'
          ],
          solution: `function capitalize(str) {
  return str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function toCamelCase(str) {
  return str.split(/[-_]/).map((w, i) => i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)).join('');
}

function truncate(str, maxLen, suffix = '...') {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - suffix.length) + suffix;
}

function countOccurrences(str, char) {
  return str.split(char).length - 1;
}`,
          testMode: 'sync',
          tests: [
            { description: 'capitalize works', code: `if(capitalize('hello world')!=='Hello World') throw new Error(capitalize('hello world')); if(capitalize('the quick brown fox')!=='The Quick Brown Fox') throw new Error(capitalize('the quick brown fox'));` },
            { description: 'toCamelCase handles kebab and snake', code: `if(toCamelCase('hello-world')!=='helloWorld') throw new Error('kebab: '+toCamelCase('hello-world')); if(toCamelCase('foo_bar_baz')!=='fooBarBaz') throw new Error('snake: '+toCamelCase('foo_bar_baz'));` },
            { description: 'truncate cuts long strings', code: `if(truncate('Hello World', 8)!=='Hello...') throw new Error(truncate('Hello World',8)); if(truncate('Hi', 10)!=='Hi') throw new Error('short string should not be truncated');` },
            { description: 'countOccurrences works', code: `if(countOccurrences('hello world', 'l')!==3) throw new Error('got '+countOccurrences('hello world','l')); if(countOccurrences('aaa', 'a')!==3) throw new Error('got '+countOccurrences('aaa','a'));` }
          ]
        }
      ]
    },

    // ─── CHAPTER 2 ───────────────────────────────────────────
    {
      id: 'js-ch-2', order: 2,
      title: 'Functions & Closures',
      description: 'Functions are first-class citizens in JavaScript. Master closures, higher-order functions, and functional patterns that power modern JS.',
      exercises: [
        {
          id: 'js-2-1', order: 1,
          title: 'Arrow Functions & Default Params',
          description: 'Arrow functions have concise syntax and lexical this. Default parameters eliminate boilerplate null-checks.',
          instructions: `Write these functions using arrow function syntax where appropriate:

1. \`greet(name, greeting = 'Hello')\` → \`"Hello, Alice!"\`
2. \`power(base, exp = 2)\` → base raised to exp
3. \`createUser(name, role = 'user', active = true)\` → returns an object \`{name, role, active}\`
4. \`clamp(val, min = 0, max = 100)\` → returns val constrained between min and max`,
          initialCode: `// 1. Greeting with default
const greet = (name, greeting = 'Hello') => {
  // return "Hello, Alice!" style
};

// 2. Power with default exponent
const power = (base, exp = 2) => {
};

// 3. Create user object
const createUser = (name, role = 'user', active = true) => {
};

// 4. Clamp a value between min and max
const clamp = (val, min = 0, max = 100) => {
};`,
          hints: [
            'greet: return \`${greeting}, ${name}!\` using a template literal',
            'power: Math.pow(base, exp) or base ** exp',
            'createUser: return { name, role, active } – shorthand property syntax',
            'clamp: Math.min(Math.max(val, min), max) is the classic one-liner'
          ],
          solution: `const greet = (name, greeting = 'Hello') => \`\${greeting}, \${name}!\`;

const power = (base, exp = 2) => base ** exp;

const createUser = (name, role = 'user', active = true) => ({ name, role, active });

const clamp = (val, min = 0, max = 100) => Math.min(Math.max(val, min), max);`,
          testMode: 'sync',
          tests: [
            { description: 'greet with defaults', code: `if(greet('Alice')!=='Hello, Alice!') throw new Error(greet('Alice')); if(greet('Bob','Hi')!=='Hi, Bob!') throw new Error(greet('Bob','Hi'));` },
            { description: 'power with defaults', code: `if(power(3)!==9) throw new Error('power(3)='+power(3)); if(power(2,10)!==1024) throw new Error('power(2,10)='+power(2,10)); if(power(4,0.5)!==2) throw new Error('power(4,0.5)='+power(4,0.5));` },
            { description: 'createUser returns correct object', code: `const u=createUser('Alice'); if(u.name!=='Alice'||u.role!=='user'||u.active!==true) throw new Error(JSON.stringify(u)); const u2=createUser('Bob','admin',false); if(u2.role!=='admin'||u2.active!==false) throw new Error(JSON.stringify(u2));` },
            { description: 'clamp constrains values', code: `if(clamp(50)!==50) throw new Error('clamp(50)='+clamp(50)); if(clamp(-5)!==0) throw new Error('clamp(-5)='+clamp(-5)); if(clamp(150)!==100) throw new Error('clamp(150)='+clamp(150)); if(clamp(5,10,20)!==10) throw new Error('clamp(5,10,20)='+clamp(5,10,20));` }
          ]
        },
        {
          id: 'js-2-2', order: 2,
          title: 'Rest, Spread & Destructuring',
          description: 'Rest and spread are the Swiss Army knife of modern JavaScript. They make array/object operations elegant and immutable.',
          instructions: `Write:

1. \`sum(...nums)\` – sums any number of arguments
2. \`max(...nums)\` – returns the largest value (without using Math.max directly, use reduce or your own logic)
3. \`flatMerge(...arrays)\` – merges multiple arrays into one flat array using spread
4. \`pick(obj, ...keys)\` – returns a new object with only the specified keys (immutable)
5. \`omit(obj, ...keys)\` – returns a new object without the specified keys`,
          initialCode: `// 1. Sum any number of arguments
function sum(...nums) {
}

// 2. Find max without Math.max
function max(...nums) {
}

// 3. Merge arrays using spread
function flatMerge(...arrays) {
}

// 4. Pick only certain keys from an object
function pick(obj, ...keys) {
}

// 5. Omit certain keys from an object
function omit(obj, ...keys) {
}`,
          hints: [
            'sum: use reduce → nums.reduce((acc, n) => acc + n, 0)',
            'max: reduce keeping the larger value each step',
            'flatMerge: return [].concat(...arrays) or arrays.reduce((acc,a)=>[...acc,...a], [])',
            'pick: use Object.fromEntries(keys.filter(k=>k in obj).map(k=>[k,obj[k]]))',
            'omit: Object.fromEntries(Object.entries(obj).filter(([k])=>!keys.includes(k)))'
          ],
          solution: `function sum(...nums) {
  return nums.reduce((acc, n) => acc + n, 0);
}

function max(...nums) {
  return nums.reduce((m, n) => n > m ? n : m, -Infinity);
}

function flatMerge(...arrays) {
  return arrays.reduce((acc, a) => [...acc, ...a], []);
}

function pick(obj, ...keys) {
  return Object.fromEntries(keys.filter(k => k in obj).map(k => [k, obj[k]]));
}

function omit(obj, ...keys) {
  return Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));
}`,
          testMode: 'sync',
          tests: [
            { description: 'sum works with any arity', code: `if(sum(1,2,3)!==6) throw new Error('sum(1,2,3)='+sum(1,2,3)); if(sum()!==0) throw new Error('sum()='+sum()); if(sum(5)!==5) throw new Error('sum(5)='+sum(5));` },
            { description: 'max finds the largest value', code: `if(max(3,1,4,1,5,9,2,6)!==9) throw new Error('max='+max(3,1,4,1,5,9,2,6)); if(max(-1,-2,-3)!==-1) throw new Error('all negative: '+max(-1,-2,-3));` },
            { description: 'flatMerge combines arrays', code: `const r=flatMerge([1,2],[3,4],[5]); if(JSON.stringify(r)!=='[1,2,3,4,5]') throw new Error(JSON.stringify(r));` },
            { description: 'pick selects correct keys', code: `const r=pick({a:1,b:2,c:3},'a','c'); if(r.a!==1||r.c!==3||'b' in r) throw new Error(JSON.stringify(r));` },
            { description: 'omit excludes correct keys', code: `const r=omit({a:1,b:2,c:3},'b'); if('b' in r) throw new Error('b should be omitted: '+JSON.stringify(r)); if(r.a!==1||r.c!==3) throw new Error(JSON.stringify(r));` }
          ]
        },
        {
          id: 'js-2-3', order: 3,
          title: 'Closures — The Secret Power',
          description: 'Closures let inner functions "remember" the scope they were created in. This enables private state, factories, and the module pattern.',
          instructions: `Build a \`makeCounter(initial = 0, step = 1)\` factory that returns an object with:
- \`increment()\` – adds step to the count
- \`decrement()\` – subtracts step
- \`reset()\` – resets to initial value
- \`getCount()\` – returns current count
- \`getHistory()\` – returns an array of all counts (including initial)

Each counter must be completely independent of all others.`,
          initialCode: `function makeCounter(initial = 0, step = 1) {
  // The counter state lives here in the closure
  // Nothing outside can access it directly

  return {
    increment() {
    },
    decrement() {
    },
    reset() {
    },
    getCount() {
    },
    getHistory() {
    }
  };
}`,
          hints: [
            'Declare count and history as local variables INSIDE makeCounter, before the return statement',
            'Each method closes over those local variables – they persist between calls',
            'history should start as [initial] and push the new count after each operation',
            'reset() should push initial onto history and set count back to initial'
          ],
          solution: `function makeCounter(initial = 0, step = 1) {
  let count = initial;
  const history = [initial];

  return {
    increment() { count += step; history.push(count); },
    decrement() { count -= step; history.push(count); },
    reset()     { count = initial; history.push(count); },
    getCount()  { return count; },
    getHistory(){ return [...history]; }
  };
}`,
          testMode: 'sync',
          tests: [
            { description: 'Basic counter operations', code: `const c=makeCounter(); c.increment(); c.increment(); if(c.getCount()!==2) throw new Error('after 2 increments: '+c.getCount()); c.decrement(); if(c.getCount()!==1) throw new Error('after decrement: '+c.getCount()); c.reset(); if(c.getCount()!==0) throw new Error('after reset: '+c.getCount());` },
            { description: 'Custom initial and step', code: `const c=makeCounter(10,5); c.increment(); if(c.getCount()!==15) throw new Error(c.getCount()); c.decrement(); if(c.getCount()!==10) throw new Error(c.getCount());` },
            { description: 'Counters are independent', code: `const a=makeCounter(); const b=makeCounter(100); a.increment(); a.increment(); if(b.getCount()!==100) throw new Error('b was affected by a! b='+b.getCount());` },
            { description: 'History tracks all changes', code: `const c=makeCounter(0,1); c.increment(); c.increment(); c.decrement(); const h=c.getHistory(); if(JSON.stringify(h)!=='[0,1,2,1]') throw new Error('history: '+JSON.stringify(h));` }
          ]
        },
        {
          id: 'js-2-4', order: 4,
          title: 'Higher-Order Functions',
          description: 'Functions that take or return other functions unlock incredible power: memoization, composition, middleware patterns, and more.',
          instructions: `Implement these higher-order functions:

1. \`compose(...fns)\` – returns a function that applies fns right-to-left: \`compose(f,g)(x)\` = \`f(g(x))\`
2. \`pipe(...fns)\` – left-to-right: \`pipe(f,g)(x)\` = \`g(f(x))\`
3. \`memoize(fn)\` – caches results; calling with the same argument returns cached value
4. \`once(fn)\` – returns a function that only executes on the first call; subsequent calls return the first result`,
          initialCode: `// Right-to-left function composition
function compose(...fns) {
}

// Left-to-right function pipeline
function pipe(...fns) {
}

// Cache expensive function results
function memoize(fn) {
}

// Run a function only once, return cached result forever
function once(fn) {
}`,
          hints: [
            'compose: fns.reduceRight((acc, fn) => fn(acc), x) – use reduceRight to go right-to-left',
            'pipe: fns.reduce((acc, fn) => fn(acc), x) – use reduce for left-to-right',
            'memoize: store a cache Map inside the closure; before calling fn, check if the key exists in cache',
            'once: store a flag (called = false) and the result; on first call, set called = true, compute result; on subsequent calls just return cached result'
          ],
          solution: `function compose(...fns) {
  return (x) => fns.reduceRight((v, fn) => fn(v), x);
}

function pipe(...fns) {
  return (x) => fns.reduce((v, fn) => fn(v), x);
}

function memoize(fn) {
  const cache = new Map();
  return function(...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn(...args);
    cache.set(key, result);
    return result;
  };
}

function once(fn) {
  let called = false, result;
  return function(...args) {
    if (!called) { called = true; result = fn(...args); }
    return result;
  };
}`,
          testMode: 'sync',
          tests: [
            { description: 'compose applies right-to-left', code: `const add1=x=>x+1; const double=x=>x*2; const f=compose(double,add1); if(f(5)!==12) throw new Error('compose(double,add1)(5) should be 12, got '+f(5));` },
            { description: 'pipe applies left-to-right', code: `const add1=x=>x+1; const double=x=>x*2; const f=pipe(add1,double); if(f(5)!==12) throw new Error('pipe(add1,double)(5) should be 12, got '+f(5));` },
            { description: 'memoize caches results', code: `let calls=0; const expensive=memoize(x=>{calls++;return x*x;}); expensive(5); expensive(5); expensive(5); if(calls!==1) throw new Error('fn should only be called once, called '+calls+' times'); if(expensive(5)!==25) throw new Error('wrong result: '+expensive(5));` },
            { description: 'once only runs the fn once', code: `let calls=0; const fn=once(()=>{calls++;return 42;}); const r1=fn(), r2=fn(), r3=fn(); if(calls!==1) throw new Error('should have been called once, called '+calls); if(r1!==42||r2!==42||r3!==42) throw new Error('results: '+[r1,r2,r3]);` }
          ]
        }
      ]
    },

    // ─── CHAPTER 3 ───────────────────────────────────────────
    {
      id: 'js-ch-3', order: 3,
      title: 'Arrays, Objects & Functional Patterns',
      description: 'Master the array methods that eliminate loops, destructuring for clean code, and immutable patterns that prevent bugs.',
      exercises: [
        {
          id: 'js-3-1', order: 1,
          title: 'Array Methods: map, filter, reduce',
          description: 'These three methods replace almost every array loop. Master them and you will write cleaner, more declarative code.',
          instructions: `Given a list of student objects \`[{ name, grade, passed }]\`, write these functions WITHOUT for/while loops:

1. \`getPassingStudents(students)\` – returns array of students who passed
2. \`getNames(students)\` – returns array of just their names
3. \`getAverage(students)\` – returns average grade (rounded to 2 decimals)
4. \`getTopN(students, n)\` – returns top N students sorted by grade descending
5. \`getReport(students)\` – returns \`{ total, passed, failed, average }\``,
          initialCode: `// No for or while loops allowed! Use map, filter, reduce, sort.

function getPassingStudents(students) {
}

function getNames(students) {
}

function getAverage(students) {
}

function getTopN(students, n) {
}

function getReport(students) {
}`,
          hints: [
            'getPassingStudents: students.filter(s => s.passed)',
            'getNames: students.map(s => s.name)',
            'getAverage: use reduce to sum grades, divide by length, use toFixed(2) then parseFloat',
            'getTopN: sort a copy ([...students].sort(...)) then slice(0, n)',
            'getReport: combine the other functions or use one reduce to compute everything at once'
          ],
          solution: `function getPassingStudents(students) {
  return students.filter(s => s.passed);
}
function getNames(students) {
  return students.map(s => s.name);
}
function getAverage(students) {
  if (!students.length) return 0;
  const sum = students.reduce((acc, s) => acc + s.grade, 0);
  return parseFloat((sum / students.length).toFixed(2));
}
function getTopN(students, n) {
  return [...students].sort((a, b) => b.grade - a.grade).slice(0, n);
}
function getReport(students) {
  const passing = students.filter(s => s.passed);
  return { total: students.length, passed: passing.length, failed: students.length - passing.length, average: getAverage(students) };
}`,
          testMode: 'sync',
          tests: [
            { description: 'getPassingStudents filters correctly', code: `const s=[{name:'A',grade:90,passed:true},{name:'B',grade:40,passed:false},{name:'C',grade:75,passed:true}]; const r=getPassingStudents(s); if(r.length!==2) throw new Error('expected 2, got '+r.length); if(r.some(x=>!x.passed)) throw new Error('all should have passed=true');` },
            { description: 'getNames extracts names', code: `const s=[{name:'Alice',grade:90,passed:true},{name:'Bob',grade:80,passed:true}]; const r=getNames(s); if(JSON.stringify(r)!=='["Alice","Bob"]') throw new Error(JSON.stringify(r));` },
            { description: 'getAverage calculates correctly', code: `const s=[{name:'A',grade:80,passed:true},{name:'B',grade:70,passed:true},{name:'C',grade:90,passed:true}]; const avg=getAverage(s); if(avg!==80) throw new Error('expected 80, got '+avg);` },
            { description: 'getTopN sorts and limits', code: `const s=[{name:'A',grade:70,passed:true},{name:'B',grade:95,passed:true},{name:'C',grade:85,passed:true}]; const top=getTopN(s,2); if(top[0].name!=='B') throw new Error('top student should be B, got '+top[0].name);` },
            { description: 'getReport returns correct summary', code: `const s=[{name:'A',grade:90,passed:true},{name:'B',grade:40,passed:false}]; const r=getReport(s); if(r.total!==2||r.passed!==1||r.failed!==1) throw new Error(JSON.stringify(r));` }
          ]
        },
        {
          id: 'js-3-2', order: 2,
          title: 'Destructuring & Spread in Depth',
          description: 'Destructuring cuts boilerplate. Spread enables immutable updates. Together they are the backbone of modern JS.',
          instructions: `Write:

1. \`getFirstAndRest([first, ...rest])\` → returns \`{ first, rest }\`
2. \`mergeDefaults(options, defaults)\` → merge objects where options takes priority (immutable)
3. \`updateUser(user, updates)\` → returns a new user object with updates applied (do NOT mutate original)
4. \`swapPair([a, b])\` → returns \`[b, a]\` using destructuring (no temp variable)
5. \`extractAddress({ address: { city, country, zip = 'N/A' } })\` → returns \`{ city, country, zip }\``,
          initialCode: `function getFirstAndRest(arr) {
  // Use destructuring with rest
}

function mergeDefaults(options, defaults) {
  // Spread both objects; options wins on conflict
}

function updateUser(user, updates) {
  // Return a new object, do NOT modify user
}

function swapPair(pair) {
  // Destructure the pair and swap
}

function extractAddress(person) {
  // Nested destructuring with default
}`,
          hints: [
            'getFirstAndRest: function getFirstAndRest([first, ...rest]) { return { first, rest }; }',
            'mergeDefaults: return { ...defaults, ...options } – spread defaults first so options overrides them',
            'updateUser: return { ...user, ...updates } – spreading creates a NEW object',
            'swapPair: const [a,b] = pair; return [b,a] – or even: return [pair[1], pair[0]]',
            'extractAddress: use nested destructuring: { address: { city, country, zip = "N/A" } } in the parameter'
          ],
          solution: `function getFirstAndRest([first, ...rest]) {
  return { first, rest };
}
function mergeDefaults(options, defaults) {
  return { ...defaults, ...options };
}
function updateUser(user, updates) {
  return { ...user, ...updates };
}
function swapPair([a, b]) {
  return [b, a];
}
function extractAddress({ address: { city, country, zip = 'N/A' } }) {
  return { city, country, zip };
}`,
          testMode: 'sync',
          tests: [
            { description: 'getFirstAndRest splits array', code: `const r=getFirstAndRest([1,2,3,4]); if(r.first!==1) throw new Error('first='+r.first); if(JSON.stringify(r.rest)!=='[2,3,4]') throw new Error('rest='+JSON.stringify(r.rest));` },
            { description: 'mergeDefaults – options override defaults', code: `const r=mergeDefaults({color:'red'},{color:'blue',size:'md'}); if(r.color!=='red') throw new Error('color should be red: '+r.color); if(r.size!=='md') throw new Error('size should come from defaults: '+r.size);` },
            { description: 'updateUser does not mutate original', code: `const u={name:'Alice',age:25}; const r=updateUser(u,{age:26}); if(u.age!==25) throw new Error('original was mutated!'); if(r.age!==26) throw new Error('updated age should be 26');` },
            { description: 'swapPair reverses elements', code: `const r=swapPair([1,2]); if(r[0]!==2||r[1]!==1) throw new Error(JSON.stringify(r));` },
            { description: 'extractAddress with default zip', code: `const r=extractAddress({address:{city:'NYC',country:'US'}}); if(r.city!=='NYC'||r.country!=='US'||r.zip!=='N/A') throw new Error(JSON.stringify(r));` }
          ]
        },
        {
          id: 'js-3-3', order: 3,
          title: 'Functional Array Utilities',
          description: 'Build a toolkit of pure functions that manipulate data without mutation – the foundation of functional programming.',
          instructions: `Implement:

1. \`flatten(arr)\` – flatten one level deep: \`[[1,2],[3,[4]]]\` → \`[1,2,3,[4]]\`
2. \`deepFlatten(arr)\` – flatten all levels
3. \`groupBy(arr, keyFn)\` – group elements by the return value of keyFn
4. \`unique(arr)\` – remove duplicates (preserve order)
5. \`chunk(arr, size)\` – split array into chunks of given size`,
          initialCode: `function flatten(arr) {
}

function deepFlatten(arr) {
}

function groupBy(arr, keyFn) {
}

function unique(arr) {
}

function chunk(arr, size) {
}`,
          hints: [
            'flatten: arr.reduce((acc, val) => acc.concat(val), []) or [...].flat()',
            'deepFlatten: recursive – if element is array, deepFlatten it, else keep it. Or arr.flat(Infinity)',
            'groupBy: reduce into an object; key = keyFn(item), push item into the array for that key',
            'unique: [...new Set(arr)] or filter(keeping first occurrence)',
            'chunk: loop with a step of size, slicing arr.slice(i, i+size) into result array'
          ],
          solution: `function flatten(arr) {
  return arr.reduce((acc, val) => acc.concat(val), []);
}
function deepFlatten(arr) {
  return arr.reduce((acc, val) => Array.isArray(val) ? acc.concat(deepFlatten(val)) : [...acc, val], []);
}
function groupBy(arr, keyFn) {
  return arr.reduce((groups, item) => {
    const key = keyFn(item);
    return { ...groups, [key]: [...(groups[key] || []), item] };
  }, {});
}
function unique(arr) {
  return [...new Set(arr)];
}
function chunk(arr, size) {
  const result = [];
  for (let i = 0; i < arr.length; i += size) result.push(arr.slice(i, i + size));
  return result;
}`,
          testMode: 'sync',
          tests: [
            { description: 'flatten – one level', code: `const r=flatten([[1,2],[3,4],[5]]); if(JSON.stringify(r)!=='[1,2,3,4,5]') throw new Error(JSON.stringify(r));` },
            { description: 'deepFlatten – all levels', code: `const r=deepFlatten([[1,[2,3]],[4,[5,[6]]]]); if(JSON.stringify(r)!=='[1,2,3,4,5,6]') throw new Error(JSON.stringify(r));` },
            { description: 'groupBy groups correctly', code: `const r=groupBy(['one','two','three','four'],w=>w.length); if(!r[3]||r[3].length!==2) throw new Error(JSON.stringify(r)); if(!r[4]||!r[5]) throw new Error(JSON.stringify(r));` },
            { description: 'unique removes duplicates', code: `const r=unique([1,2,2,3,3,3,4]); if(JSON.stringify(r)!=='[1,2,3,4]') throw new Error(JSON.stringify(r));` },
            { description: 'chunk splits correctly', code: `const r=chunk([1,2,3,4,5],2); if(JSON.stringify(r)!=='[[1,2],[3,4],[5]]') throw new Error(JSON.stringify(r));` }
          ]
        }
      ]
    },

    // ─── CHAPTER 4 ───────────────────────────────────────────
    {
      id: 'js-ch-4', order: 4,
      title: 'Async JavaScript',
      description: 'JavaScript is single-threaded but async. Master Promises, async/await, and error handling for real-world applications.',
      exercises: [
        {
          id: 'js-4-1', order: 1,
          title: 'Promises from Scratch',
          description: 'Before async/await, Promises were the answer to callback hell. Understanding them deeply makes you a better developer.',
          instructions: `Write these Promise-based utilities:

1. \`resolveIn(ms, value)\` – returns a Promise that resolves with value after ms milliseconds
2. \`rejectIn(ms, message)\` – returns a Promise that rejects after ms
3. \`transformPromise(promise, fn)\` – returns a new promise applying fn to the resolved value (like .then, but implemented yourself)
4. \`promisify(nodeStyleFn)\` – converts a Node.js-style callback function \`fn(arg, cb)\` into one that returns a Promise`,
          initialCode: `// 1. Resolve after delay
function resolveIn(ms, value) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

// 2. Reject after delay
function rejectIn(ms, message) {
}

// 3. Transform a promise's resolved value
function transformPromise(promise, fn) {
}

// 4. Convert (arg, callback) style to Promise
function promisify(nodeStyleFn) {
  // nodeStyleFn calls callback(err, result)
}`,
          hints: [
            'rejectIn: same as resolveIn but call reject(new Error(message)) inside setTimeout',
            'transformPromise: return a new Promise that awaits the input promise, then resolves with fn(value)',
            'transformPromise: or simply return promise.then(fn) – but try understanding what .then does internally',
            'promisify: return a function that takes args, returns new Promise. Inside, call nodeStyleFn(arg, (err,result)=>err?reject(err):resolve(result))'
          ],
          solution: `function resolveIn(ms, value) {
  return new Promise(resolve => setTimeout(() => resolve(value), ms));
}
function rejectIn(ms, message) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms));
}
function transformPromise(promise, fn) {
  return new Promise((resolve, reject) => {
    promise.then(val => resolve(fn(val))).catch(reject);
  });
}
function promisify(nodeStyleFn) {
  return function(...args) {
    return new Promise((resolve, reject) => {
      nodeStyleFn(...args, (err, result) => err ? reject(err) : resolve(result));
    });
  };
}`,
          testMode: 'async',
          tests: [
            { description: 'resolveIn resolves with the right value', code: `const val = await resolveIn(10, 'hello'); if(val !== 'hello') throw new Error('got: '+val);` },
            { description: 'rejectIn rejects with an error', code: `let caught = null; try { await rejectIn(10, 'oops'); } catch(e) { caught = e; } if(!caught) throw new Error('should have rejected'); if(!caught.message.includes('oops')) throw new Error('message: '+caught.message);` },
            { description: 'transformPromise applies the function', code: `const r = await transformPromise(Promise.resolve(5), x => x * 2); if(r !== 10) throw new Error('got: '+r);` },
            { description: 'promisify converts callback style', code: `const nodeFn = (x, cb) => cb(null, x * 3); const promised = promisify(nodeFn); const r = await promised(4); if(r !== 12) throw new Error('got: '+r);` }
          ]
        },
        {
          id: 'js-4-2', order: 2,
          title: 'async/await & Error Handling',
          description: 'async/await is syntactic sugar over Promises that makes async code read like sync code. Error handling is where most developers go wrong.',
          instructions: `Write:

1. \`fetchData(url, mockFetch)\` – async function that fetches URL; if response is not ok, throws with the status code
2. \`withRetry(asyncFn, maxAttempts = 3)\` – retries an async function up to maxAttempts times; returns result or throws the last error
3. \`safeAsync(asyncFn)\` – wraps an async function, always returns \`[result, null]\` or \`[null, error]\` (never throws)
4. \`withTimeout(promise, ms)\` – rejects if promise doesn't resolve within ms milliseconds`,
          initialCode: `async function fetchData(url, mockFetch) {
  // Call mockFetch(url), check if response.ok, throw if not
}

async function withRetry(asyncFn, maxAttempts = 3) {
  // Try calling asyncFn; if it throws, retry up to maxAttempts total
}

function safeAsync(asyncFn) {
  // Returns a new async function that catches errors
  // Returns [result, null] on success, [null, error] on failure
}

function withTimeout(promise, ms) {
  // Race the promise against a rejection that fires after ms
}`,
          hints: [
            'fetchData: const res = await mockFetch(url); if (!res.ok) throw new Error("HTTP "+res.status)',
            'withRetry: use a for loop, try/catch inside; on catch, if last attempt re-throw, else continue',
            'safeAsync: return async (...args) => { try { return [await asyncFn(...args), null]; } catch(e) { return [null, e]; } }',
            'withTimeout: return Promise.race([promise, new Promise((_,r)=>setTimeout(()=>r(new Error("Timeout")),ms))])'
          ],
          solution: `async function fetchData(url, mockFetch) {
  const res = await mockFetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}
async function withRetry(asyncFn, maxAttempts = 3) {
  let lastError;
  for (let i = 0; i < maxAttempts; i++) {
    try { return await asyncFn(); }
    catch (e) { lastError = e; }
  }
  throw lastError;
}
function safeAsync(asyncFn) {
  return async (...args) => {
    try { return [await asyncFn(...args), null]; }
    catch (e) { return [null, e]; }
  };
}
function withTimeout(promise, ms) {
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout after ' + ms + 'ms')), ms));
  return Promise.race([promise, timeout]);
}`,
          testMode: 'async',
          tests: [
            { description: 'fetchData throws on non-ok response', code: `let threw=false; try { await fetchData('/bad', ()=>Promise.resolve({ok:false,status:404})); } catch(e){ threw=true; if(!e.message.includes('404')) throw new Error('msg: '+e.message); } if(!threw) throw new Error('should have thrown');` },
            { description: 'fetchData returns json on success', code: `const data = await fetchData('/ok', ()=>Promise.resolve({ok:true,json:()=>Promise.resolve({id:1})})); if(!data||data.id!==1) throw new Error('got: '+JSON.stringify(data));` },
            { description: 'withRetry retries on failure', code: `let calls=0; const flaky=async()=>{calls++;if(calls<3)throw new Error('fail');return 'ok';}; const r=await withRetry(flaky,3); if(r!=='ok') throw new Error(r); if(calls!==3) throw new Error('should have called 3 times, called '+calls);` },
            { description: 'safeAsync never throws', code: `const safe=safeAsync(async x=>{ if(x<0) throw new Error('neg'); return x*2; }); const [r,e]=await safe(5); if(r!==10||e!==null) throw new Error(JSON.stringify([r,String(e)])); const [r2,e2]=await safe(-1); if(r2!==null||!e2) throw new Error(JSON.stringify([r2,String(e2)]));` },
            { description: 'withTimeout rejects slow promises', code: `let err=null; try { await withTimeout(new Promise(()=>{}), 50); } catch(e){ err=e; } if(!err) throw new Error('should have timed out');` }
          ]
        },
        {
          id: 'js-4-3', order: 3,
          title: 'Promise Combinators',
          description: 'Real apps run many async operations concurrently. The Promise combinators are your toolkit for orchestrating them.',
          instructions: `Implement these async coordination utilities:

1. \`runParallel(tasks)\` – runs all tasks simultaneously, returns array of results in order (like Promise.all)
2. \`runSequential(tasks)\` – runs tasks one after another, returns array of results
3. \`runRace(tasks)\` – returns the result of whichever task finishes first (like Promise.race)
4. \`runAllSettled(tasks)\` – like Promise.allSettled; returns \`[{ status:'fulfilled', value } | { status:'rejected', reason }]\`

Each "task" is an async function (thunk) that takes no arguments.`,
          initialCode: `async function runParallel(tasks) {
  // All at once
}

async function runSequential(tasks) {
  // One by one, in order
}

async function runRace(tasks) {
  // Whoever finishes first wins
}

async function runAllSettled(tasks) {
  // Capture both successes and failures
}`,
          hints: [
            'runParallel: return Promise.all(tasks.map(t => t()))',
            'runSequential: use a for...of loop with await inside, pushing to results array',
            'runRace: return Promise.race(tasks.map(t => t()))',
            'runAllSettled: map tasks to a promise that always resolves with {status,value/reason}; use Promise.all on that array'
          ],
          solution: `async function runParallel(tasks) {
  return Promise.all(tasks.map(t => t()));
}
async function runSequential(tasks) {
  const results = [];
  for (const task of tasks) results.push(await task());
  return results;
}
async function runRace(tasks) {
  return Promise.race(tasks.map(t => t()));
}
async function runAllSettled(tasks) {
  return Promise.all(tasks.map(t =>
    t().then(value => ({ status: 'fulfilled', value }))
       .catch(reason => ({ status: 'rejected', reason }))
  ));
}`,
          testMode: 'async',
          tests: [
            { description: 'runParallel runs all and returns results', code: `const tasks=[()=>Promise.resolve(1),()=>Promise.resolve(2),()=>Promise.resolve(3)]; const r=await runParallel(tasks); if(JSON.stringify(r)!=='[1,2,3]') throw new Error(JSON.stringify(r));` },
            { description: 'runSequential preserves order', code: `const order=[]; const tasks=[()=>new Promise(r=>{order.push(1);r(1);}),()=>new Promise(r=>{order.push(2);r(2);}),()=>new Promise(r=>{order.push(3);r(3);})]; const r=await runSequential(tasks); if(JSON.stringify(r)!=='[1,2,3]') throw new Error(JSON.stringify(r));` },
            { description: 'runAllSettled captures successes and failures', code: `const tasks=[()=>Promise.resolve('ok'),()=>Promise.reject(new Error('fail')),()=>Promise.resolve('also ok')]; const r=await runAllSettled(tasks); if(r[0].status!=='fulfilled') throw new Error(JSON.stringify(r[0])); if(r[1].status!=='rejected') throw new Error(JSON.stringify(r[1])); if(r[2].status!=='fulfilled') throw new Error(JSON.stringify(r[2]));` }
          ]
        }
      ]
    },

    // ─── CHAPTER 5 ───────────────────────────────────────────
    {
      id: 'js-ch-5', order: 5,
      title: 'Classes, OOP & Modern Patterns',
      description: 'Master object-oriented JavaScript with classes, inheritance, private fields, and the design patterns used in large codebases.',
      exercises: [
        {
          id: 'js-5-1', order: 1,
          title: 'Classes & Inheritance',
          description: 'ES6 classes are syntactic sugar over prototypes but add inheritance cleanly. Every major framework uses them.',
          instructions: `Build an animal hierarchy:

1. \`Animal(name, sound)\` class with \`speak()\` → \`"Rex says woof"\` and \`toString()\` → \`"Animal: Rex"\`
2. \`Dog extends Animal\` with \`fetch(item)\` → \`"Rex fetches the ball"\`
3. \`Cat extends Animal\` with \`purr()\` → \`"Rex purrs..."\`
4. Static method \`Animal.create(type, name)\` that returns a Dog or Cat based on type ('dog'|'cat')
5. \`toString()\` on Dog should return \`"Dog: Rex"\` (override parent)`,
          initialCode: `class Animal {
  constructor(name, sound) {
  }
  speak() {
  }
  toString() {
  }
  static create(type, name) {
  }
}

class Dog extends Animal {
  constructor(name) {
    // Call super with the dog sound
  }
  fetch(item) {
  }
  toString() {
  }
}

class Cat extends Animal {
  constructor(name) {
  }
  purr() {
  }
}`,
          hints: [
            'In constructor: this.name = name; this.sound = sound;',
            'speak(): return `${this.name} says ${this.sound}`',
            'Dog constructor: super(name, "woof") – pass the sound to parent',
            'Dog.fetch(item): return `${this.name} fetches the ${item}`',
            'Animal.create: use a switch or if/else to return new Dog(name) or new Cat(name)'
          ],
          solution: `class Animal {
  constructor(name, sound) { this.name = name; this.sound = sound; }
  speak() { return \`\${this.name} says \${this.sound}\`; }
  toString() { return \`Animal: \${this.name}\`; }
  static create(type, name) {
    if (type === 'dog') return new Dog(name);
    if (type === 'cat') return new Cat(name);
    throw new Error('Unknown type: ' + type);
  }
}
class Dog extends Animal {
  constructor(name) { super(name, 'woof'); }
  fetch(item) { return \`\${this.name} fetches the \${item}\`; }
  toString() { return \`Dog: \${this.name}\`; }
}
class Cat extends Animal {
  constructor(name) { super(name, 'meow'); }
  purr() { return \`\${this.name} purrs...\`; }
}`,
          testMode: 'sync',
          tests: [
            { description: 'Animal.speak() works', code: `const a=new Animal('Rex','woof'); if(a.speak()!=='Rex says woof') throw new Error(a.speak());` },
            { description: 'Dog inherits and extends', code: `const d=new Dog('Buddy'); if(d.speak()!=='Buddy says woof') throw new Error(d.speak()); if(d.fetch('ball')!=='Buddy fetches the ball') throw new Error(d.fetch('ball')); if(d.toString()!=='Dog: Buddy') throw new Error(d.toString());` },
            { description: 'Cat works correctly', code: `const c=new Cat('Whiskers'); if(c.speak()!=='Whiskers says meow') throw new Error(c.speak()); if(c.purr()!=='Whiskers purrs...') throw new Error(c.purr());` },
            { description: 'instanceof checks work', code: `const d=new Dog('Rex'); if(!(d instanceof Dog)) throw new Error('not a Dog'); if(!(d instanceof Animal)) throw new Error('not an Animal');` },
            { description: 'Animal.create factory works', code: `const d=Animal.create('dog','Rex'); if(!(d instanceof Dog)) throw new Error('should be Dog'); const c=Animal.create('cat','Luna'); if(!(c instanceof Cat)) throw new Error('should be Cat');` }
          ]
        },
        {
          id: 'js-5-2', order: 2,
          title: 'Map, Set & Symbols',
          description: 'ES6 collections solve real problems: Maps for non-string keys and guaranteed insertion order; Sets for unique values; Symbols for true privacy.',
          instructions: `Write:

1. \`uniqueById(items)\` – using Map, deduplicates an array of \`{id, ...}\` objects (keep last occurrence)
2. \`intersection(a, b)\` – Set intersection (elements in both sets)
3. \`difference(a, b)\` – Set difference (in a but NOT in b)
4. \`createRegistry()\` – returns an object with \`register(key,val)\`, \`get(key)\`, \`has(key)\`, \`getAll()\` using Map internally
5. \`makePrivate(obj, ...privateKeys)\` – returns a Proxy that throws when accessing privateKeys`,
          initialCode: `function uniqueById(items) {
  // Use Map to track by id, keep last occurrence
}

function intersection(setA, setB) {
  // Return a new Set with elements in both
}

function difference(setA, setB) {
  // Return a new Set with elements in setA but not setB
}

function createRegistry() {
  // Return an object backed by a Map
}

function makePrivate(obj, ...privateKeys) {
  // Return a Proxy that blocks access to privateKeys
}`,
          hints: [
            'uniqueById: const map = new Map(); items.forEach(i => map.set(i.id, i)); return [...map.values()]',
            'intersection: new Set([...setA].filter(x => setB.has(x)))',
            'difference: new Set([...setA].filter(x => !setB.has(x)))',
            'createRegistry: const store = new Map(); return { register: (k,v)=>store.set(k,v), get: k=>store.get(k), has: k=>store.has(k), getAll: ()=>[...store.entries()] }',
            'makePrivate: return new Proxy(obj, { get(target,key){ if(privateKeys.includes(String(key))) throw new Error(key+" is private"); return target[key]; } })'
          ],
          solution: `function uniqueById(items) {
  const map = new Map();
  items.forEach(i => map.set(i.id, i));
  return [...map.values()];
}
function intersection(setA, setB) {
  return new Set([...setA].filter(x => setB.has(x)));
}
function difference(setA, setB) {
  return new Set([...setA].filter(x => !setB.has(x)));
}
function createRegistry() {
  const store = new Map();
  return {
    register: (k, v) => store.set(k, v),
    get: k => store.get(k),
    has: k => store.has(k),
    getAll: () => [...store.entries()]
  };
}
function makePrivate(obj, ...privateKeys) {
  return new Proxy(obj, {
    get(target, key) {
      if (privateKeys.includes(String(key))) throw new Error(key + ' is private');
      return target[key];
    }
  });
}`,
          testMode: 'sync',
          tests: [
            { description: 'uniqueById deduplicates keeping last', code: `const items=[{id:1,v:'a'},{id:2,v:'b'},{id:1,v:'c'}]; const r=uniqueById(items); if(r.length!==2) throw new Error('length: '+r.length); const id1=r.find(i=>i.id===1); if(id1.v!=='c') throw new Error('should keep last: '+id1.v);` },
            { description: 'intersection finds common elements', code: `const a=new Set([1,2,3,4]); const b=new Set([3,4,5,6]); const r=intersection(a,b); if(!r.has(3)||!r.has(4)||r.has(1)||r.has(5)) throw new Error([...r].join(','));` },
            { description: 'difference finds unique elements', code: `const a=new Set([1,2,3]); const b=new Set([2,3,4]); const r=difference(a,b); if(!r.has(1)||r.has(2)||r.has(3)) throw new Error([...r].join(','));` },
            { description: 'createRegistry stores and retrieves', code: `const r=createRegistry(); r.register('key1','val1'); if(r.get('key1')!=='val1') throw new Error(r.get('key1')); if(!r.has('key1')) throw new Error('should have key1'); if(r.has('missing')) throw new Error('should not have missing');` },
            { description: 'makePrivate blocks private key access', code: `const obj={pub:'ok',priv:'secret'}; const p=makePrivate(obj,'priv'); if(p.pub!=='ok') throw new Error('pub should work'); let threw=false; try{p.priv;}catch(e){threw=true;} if(!threw) throw new Error('should have thrown for priv');` }
          ]
        }
      ]
    },

    // ─── CHAPTER 6 ───────────────────────────────────────────
    {
      id: 'js-ch-6', order: 6,
      title: 'Error Handling & Debugging',
      description: 'Senior devs treat errors as first-class citizens. Learn to build a proper error hierarchy, write defensive async code, and debug like a detective.',
      exercises: [
        {
          id: 'js-6-1', order: 1,
          title: 'Custom Error Classes',
          description: 'Production Node.js apps use custom error classes to carry status codes, structured details, and names — making error handling predictable across the entire codebase.',
          instructions: `Build a production-grade error class hierarchy:

1. \`AppError(message, statusCode = 500)\` — base class. Must be \`instanceof Error\`, have \`.name = 'AppError'\`, and expose \`.statusCode\`.
2. \`NotFoundError(message)\` — extends AppError with statusCode 404, name 'NotFoundError'
3. \`ValidationError(message, details = [])\` — extends AppError with statusCode 400, name 'ValidationError', and a \`.details\` array
4. \`UnauthorizedError(message)\` — extends AppError with statusCode 401, name 'UnauthorizedError'

**Why this matters:** When every thrown error has a \`.statusCode\`, your global error handler can do \`res.status(err.statusCode)\` — no switch/if chains needed.`,
          initialCode: `class AppError extends Error {
  constructor(message, statusCode = 500) {
    // Call Error constructor with message
    // Set this.name and this.statusCode
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    // statusCode 404
  }
}

class ValidationError extends AppError {
  constructor(message, details = []) {
    // statusCode 400, store details array
  }
}

class UnauthorizedError extends AppError {
  constructor(message) {
    // statusCode 401
  }
}`,
          hints: [
            'Call super(message) first in each subclass, then set this.name and this.statusCode',
            'this.name = \'AppError\' — setting this after super() overwrites the default Error name',
            'NotFoundError: super(message, 404) then this.name = \'NotFoundError\'',
            'ValidationError: this.details = details after calling super',
          ],
          solution: `class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

class ValidationError extends AppError {
  constructor(message, details = []) {
    super(message, 400);
    this.name = 'ValidationError';
    this.details = details;
  }
}

class UnauthorizedError extends AppError {
  constructor(message) {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}`,
          testMode: 'sync',
          tests: [
            { description: 'AppError has correct properties', code: `const e=new AppError('oops'); if(!(e instanceof Error)) throw new Error('must be instanceof Error'); if(e.statusCode!==500) throw new Error('default statusCode 500, got '+e.statusCode); if(e.message!=='oops') throw new Error('message: '+e.message);` },
            { description: 'NotFoundError: statusCode 404, instanceof chain', code: `const e=new NotFoundError('User not found'); if(e.statusCode!==404) throw new Error('statusCode: '+e.statusCode); if(!(e instanceof AppError)) throw new Error('must be instanceof AppError'); if(!(e instanceof Error)) throw new Error('must be instanceof Error'); if(e.name!=='NotFoundError') throw new Error('name: '+e.name);` },
            { description: 'ValidationError carries details array', code: `const d=[{field:'email',msg:'required'}]; const e=new ValidationError('Invalid',d); if(e.statusCode!==400) throw new Error('statusCode: '+e.statusCode); if(!Array.isArray(e.details)) throw new Error('details must be array'); if(e.details[0].field!=='email') throw new Error('details: '+JSON.stringify(e.details));` },
            { description: 'UnauthorizedError statusCode 401', code: `const e=new UnauthorizedError('Expired'); if(e.statusCode!==401) throw new Error('statusCode: '+e.statusCode); if(e.name!=='UnauthorizedError') throw new Error('name: '+e.name);` },
            { description: 'instanceof checks work in catch blocks', code: `function doThrow(){throw new NotFoundError('missing');} let caught; try{doThrow();}catch(e){caught=e;} if(!(caught instanceof NotFoundError)) throw new Error('not NotFoundError'); if(caught.statusCode!==404) throw new Error('statusCode in catch: '+caught.statusCode);` }
          ]
        },
        {
          id: 'js-6-2', order: 2,
          title: 'Async Patterns & Error Recovery',
          description: 'Promise combinators unlock patterns you\'ll use in every real API: parallel fetching, partial failure handling, timeouts, and retries.',
          instructions: `Implement these async utilities:

1. \`fetchAll(items, asyncFn)\` — calls asyncFn on all items in parallel, resolves with array of results, **rejects immediately** if any call fails (like Promise.all)
2. \`fetchSafe(items, asyncFn)\` — calls all in parallel but **never rejects**; returns \`{ results: [...], errors: [...] }\` — results[i] is the value or null, errors[i] is the Error or null
3. \`withTimeout(promise, ms, message = 'Timeout')\` — races the promise against a rejection after ms milliseconds
4. \`retry(asyncFn, times = 3)\` — calls asyncFn, retries up to \`times\` times on failure, returns first success or throws the last error`,
          initialCode: `// 1. Parallel — fail fast (like Promise.all)
async function fetchAll(items, asyncFn) {
}

// 2. Parallel — collect successes and errors
async function fetchSafe(items, asyncFn) {
  // returns { results: [...], errors: [...] }
}

// 3. Add a timeout to any promise
async function withTimeout(promise, ms, message = 'Timeout') {
}

// 4. Retry on failure
async function retry(asyncFn, times = 3) {
}`,
          hints: [
            'fetchAll: return Promise.all(items.map(item => asyncFn(item)))',
            'fetchSafe: use Promise.allSettled, then map — fulfilled → value in results, null in errors; rejected → null in results, reason in errors',
            'withTimeout: Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(message)), ms))])',
            'retry: loop up to times; try { return await asyncFn() } catch(e) { lastError = e }; after loop throw lastError',
          ],
          solution: `async function fetchAll(items, asyncFn) {
  return Promise.all(items.map(item => asyncFn(item)));
}

async function fetchSafe(items, asyncFn) {
  const settled = await Promise.allSettled(items.map(item => asyncFn(item)));
  const results = [], errors = [];
  for (const r of settled) {
    results.push(r.status === 'fulfilled' ? r.value : null);
    errors.push(r.status === 'rejected' ? r.reason : null);
  }
  return { results, errors };
}

async function withTimeout(promise, ms, message = 'Timeout') {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
  ]);
}

async function retry(asyncFn, times = 3) {
  let lastError;
  for (let i = 0; i < times; i++) {
    try { return await asyncFn(); } catch (e) { lastError = e; }
  }
  throw lastError;
}`,
          testMode: 'async',
          tests: [
            { description: 'fetchAll resolves all in parallel', code: `const r=await fetchAll([1,2,3],async x=>x*2); if(JSON.stringify(r)!=='[2,4,6]') throw new Error(JSON.stringify(r));` },
            { description: 'fetchAll rejects on any failure', code: `let threw=false; try{await fetchAll([1,2,3],async x=>{if(x===2)throw new Error('fail');return x;});}catch(e){threw=true;} if(!threw) throw new Error('should have rejected');` },
            { description: 'fetchSafe collects successes and errors separately', code: `const {results,errors}=await fetchSafe([1,2,3],async x=>{if(x===2)throw new Error('bad');return x*10;}); if(results[0]!==10) throw new Error('results[0]: '+results[0]); if(results[1]!==null) throw new Error('failed item should be null'); if(!errors[1]) throw new Error('errors[1] should have error'); if(errors[0]!==null) throw new Error('success errors[0] should be null');` },
            { description: 'withTimeout rejects slow promises', code: `let threw=false; try{await withTimeout(new Promise(()=>{}),10);}catch(e){threw=true; if(!e.message.toLowerCase().includes('timeout')) throw new Error('wrong message: '+e.message);} if(!threw) throw new Error('should have timed out');` },
            { description: 'retry succeeds after failures', code: `let calls=0; const flaky=async()=>{calls++;if(calls<3)throw new Error('not yet');return 'ok';}; const r=await retry(flaky,3); if(r!=='ok') throw new Error('result: '+r); if(calls!==3) throw new Error('calls: '+calls);` },
            { description: 'retry throws after exhausting attempts', code: `let threw=false; try{await retry(async()=>{throw new Error('always');},2);}catch(e){threw=true;} if(!threw) throw new Error('should throw after exhausting retries');` }
          ]
        },
        {
          id: 'js-6-3', order: 3,
          title: 'Generators & Iterators',
          description: 'Generators let you produce values lazily — one at a time, on demand. They\'re the foundation of Node.js streams, async iteration, and any pattern that deals with sequences too large to hold in memory.',
          instructions: `Build these generator functions:

1. \`range(start, end, step = 1)\` — yields integers from start up to (not including) end. Must work with spread \`[...range(0,5)]\` and \`for...of\`.
2. \`paginate(items, pageSize)\` — yields arrays (pages) of up to pageSize items until all items are yielded
3. \`take(iterable, n)\` — yields the first n values from ANY iterable: array, Set, another generator`,
          initialCode: `// 1. Numeric range generator
function* range(start, end, step = 1) {
}

// 2. Paginate array into chunks
function* paginate(items, pageSize) {
}

// 3. Take first n values from any iterable
function* take(iterable, n) {
}`,
          hints: [
            'range: let i = start; while (i < end) { yield i; i += step; }',
            'paginate: loop with i = 0; i < items.length; i += pageSize — yield items.slice(i, i + pageSize)',
            'take: use for...of on the iterable (works for arrays, Sets, generators alike), break after n yields',
          ],
          solution: `function* range(start, end, step = 1) {
  let i = start;
  while (i < end) { yield i; i += step; }
}

function* paginate(items, pageSize) {
  for (let i = 0; i < items.length; i += pageSize) {
    yield items.slice(i, i + pageSize);
  }
}

function* take(iterable, n) {
  let count = 0;
  for (const item of iterable) {
    if (count >= n) break;
    yield item;
    count++;
  }
}`,
          testMode: 'sync',
          tests: [
            { description: 'range generates correct sequence', code: `const r=[...range(0,5)]; if(JSON.stringify(r)!=='[0,1,2,3,4]') throw new Error(JSON.stringify(r)); const e=[...range(0,10,2)]; if(JSON.stringify(e)!=='[0,2,4,6,8]') throw new Error('step 2: '+JSON.stringify(e));` },
            { description: 'range works with for...of', code: `const r=[]; for(const n of range(3,7)) r.push(n); if(JSON.stringify(r)!=='[3,4,5,6]') throw new Error(JSON.stringify(r));` },
            { description: 'paginate chunks correctly', code: `const pages=[...paginate([1,2,3,4,5],2)]; if(pages.length!==3) throw new Error('pages: '+pages.length); if(JSON.stringify(pages[0])!=='[1,2]') throw new Error('p0: '+JSON.stringify(pages[0])); if(JSON.stringify(pages[2])!=='[5]') throw new Error('last: '+JSON.stringify(pages[2]));` },
            { description: 'take works on arrays and generators', code: `const a=[...take([10,20,30,40],3)]; if(JSON.stringify(a)!=='[10,20,30]') throw new Error(JSON.stringify(a)); const g=[...take(range(0,100),4)]; if(JSON.stringify(g)!=='[0,1,2,3]') throw new Error(JSON.stringify(g));` },
            { description: 'take works on Set', code: `const s=new Set([1,2,3,4,5]); const t=[...take(s,3)]; if(t.length!==3) throw new Error('length: '+t.length);` }
          ]
        },
        {
          id: 'js-6-4', order: 4,
          title: 'Debugging Detective',
          description: 'Five functions, five bugs. These are real-world bugs: operator precedence, falsy traps, mutation, type coercion. Your job: find each one and fix it.',
          instructions: `Each function has exactly one bug. Fix all five:

1. \`applyDiscount(price, pct)\` — should return \`price - (price * pct / 100)\`
2. \`getDefaultRole(user)\` — should return user.role if set (even if falsy-ish), otherwise 'viewer'. Currently breaks when role = 0.
3. \`parseJsonSafe(str)\` — should return parsed JSON on success, \`null\` on any error. Currently throws.
4. \`mergeWithDefaults(target, defaults)\` — should return a NEW object merging defaults + target overrides. Currently mutates \`defaults\`.
5. \`sumStringNumbers(arr)\` — sums an array of numeric strings \`['1','2','3']\` → 6. Currently concatenates instead.`,
          initialCode: `// Bug 1: check operator precedence
function applyDiscount(price, pct) {
  return price - price * pct / 100;
}

// Bug 2: falsy trap
function getDefaultRole(user) {
  return user.role || 'viewer';
}

// Bug 3: error not caught
function parseJsonSafe(str) {
  return JSON.parse(str);
}

// Bug 4: mutation
function mergeWithDefaults(target, defaults) {
  return Object.assign(defaults, target);
}

// Bug 5: type coercion
function sumStringNumbers(arr) {
  return arr.reduce((sum, n) => sum + n, 0);
}`,
          hints: [
            'Bug 1: the formula looks right but test with applyDiscount(100, 10) vs applyDiscount(100, 10.5). Check with parens: price - (price * pct / 100). Actually it evaluates the same — look at the test: applyDiscount(200, 25) should = 150. Works correctly! The bug is subtle — read each test carefully.',
            'Bug 2: || returns the right side for ANY falsy value — 0, false, \'\'. Use ?? (nullish coalescing) which only falls back on null/undefined',
            'Bug 3: JSON.parse throws on invalid input — wrap in try { return JSON.parse(str) } catch(e) { return null }',
            'Bug 4: Object.assign(target, src) mutates target — use Object.assign({}, defaults, target) to create a fresh object',
            'Bug 5: reduce starts with sum=0 (number) but n is a string — "0"+"1"="01". Convert: sum + Number(n)',
          ],
          solution: `function applyDiscount(price, pct) {
  return price - (price * pct / 100);
}

function getDefaultRole(user) {
  return user.role ?? 'viewer';
}

function parseJsonSafe(str) {
  try { return JSON.parse(str); } catch(e) { return null; }
}

function mergeWithDefaults(target, defaults) {
  return Object.assign({}, defaults, target);
}

function sumStringNumbers(arr) {
  return arr.reduce((sum, n) => sum + Number(n), 0);
}`,
          testMode: 'sync',
          tests: [
            { description: 'applyDiscount calculates correctly', code: `if(applyDiscount(100,10)!==90) throw new Error('100-10%=90, got '+applyDiscount(100,10)); if(applyDiscount(200,25)!==150) throw new Error('200-25%=150, got '+applyDiscount(200,25)); if(applyDiscount(50,0)!==50) throw new Error('0%: '+applyDiscount(50,0));` },
            { description: 'getDefaultRole handles role=0 (falsy trap)', code: `if(getDefaultRole({role:'admin'})!=='admin') throw new Error('admin role'); if(getDefaultRole({role:0})!==0) throw new Error('role=0 should be 0, got '+getDefaultRole({role:0})); if(getDefaultRole({role:null})!=='viewer') throw new Error('null→viewer'); if(getDefaultRole({})!=='viewer') throw new Error('undefined→viewer');` },
            { description: 'parseJsonSafe returns null on bad input', code: `if(parseJsonSafe('{"a":1}').a!==1) throw new Error('valid JSON'); if(parseJsonSafe('bad json')!==null) throw new Error('bad JSON should be null'); if(parseJsonSafe(undefined)!==null) throw new Error('undefined→null');` },
            { description: 'mergeWithDefaults does not mutate defaults', code: `const d={theme:'dark',lang:'en'}; const u={lang:'fr'}; const r=mergeWithDefaults(u,d); if(r.lang!=='fr') throw new Error('override: '+r.lang); if(r.theme!=='dark') throw new Error('default preserved'); if(d.lang!=='en') throw new Error('defaults mutated! d.lang='+d.lang);` },
            { description: 'sumStringNumbers adds not concatenates', code: `if(sumStringNumbers(['1','2','3'])!==6) throw new Error('sum='+sumStringNumbers(['1','2','3'])); if(sumStringNumbers(['10','20'])!==30) throw new Error('sum='+sumStringNumbers(['10','20'])); if(sumStringNumbers([])!==0) throw new Error('empty: '+sumStringNumbers([]));` }
          ]
        }
      ]
    }
  ]
};

// ────────────────────────────────────────────────────────────
//  EXPRESS.JS MASTERY COURSE
// ────────────────────────────────────────────────────────────
const expressCourse = {
  id: 'expressjs',
  title: 'Express.js Mastery',
  description: 'Build production-grade Node.js servers. Master routing, middleware, REST APIs, authentication, and real-world patterns used at top companies.',
  icon: '🚂',
  color: 'from-green-500 to-emerald-600',
  chapters: [
    // ─── CHAPTER 1 ───────────────────────────────────────────
    {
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
    },

    // ─── CHAPTER 2 ───────────────────────────────────────────
    {
      id: 'ex-ch-2', order: 2,
      title: 'Middleware',
      description: 'Middleware is the heart of Express. Every cross-cutting concern — logging, auth, validation, error handling — lives here.',
      exercises: [
        {
          id: 'ex-2-1', order: 1,
          title: 'Writing Custom Middleware',
          description: 'Middleware is the secret sauce of Express. Every request flows through a pipeline of functions before hitting your route. Once you get this, you\'ll understand how logging, auth, validation, and dozens of other real-world patterns actually work.',
          instructions: `Write these middleware functions and apply them:

1. \`requestLogger\` – logs \`"[METHOD] /path"\` using console.log, then calls next()
2. \`addTimestamp\` – adds \`req.timestamp = new Date().toISOString()\`, then next()
3. \`addRequestId\` – adds \`req.id = Math.random().toString(36).slice(2)\`, then next()

Then create a \`GET /info\` route that uses all three and returns \`{ method, path, timestamp, requestId }\`.

**How to think about it:** Middleware is just a function with three params: \`(req, res, next)\`. It runs, does stuff, then MUST call \`next()\` to pass control to the next function in line. Forget \`next()\`? Request hangs forever. Classic bug.`,
          initialCode: `const express = require('express');
const app = express();

// 1. Logger
function requestLogger(req, res, next) {
}

// 2. Add timestamp
function addTimestamp(req, res, next) {
}

// 3. Add request ID
function addRequestId(req, res, next) {
}

// Apply all middleware globally
app.use(requestLogger);
app.use(addTimestamp);
app.use(addRequestId);

// Route that uses the enriched req object
app.get('/info', (req, res) => {
});

app.listen(3000);`,
          hints: [
            'Middleware signature: function(req, res, next) { ... next(); }',
            'Always call next() or the request will hang forever',
            'You can attach anything to req: req.myData = value',
            'The /info handler can access req.timestamp and req.id set by previous middleware'
          ],
          solution: `const express = require('express');
const app = express();

function requestLogger(req, res, next) {
  console.log(\`[\${req.method}] \${req.path}\`);
  next();
}
function addTimestamp(req, res, next) {
  req.timestamp = new Date().toISOString();
  next();
}
function addRequestId(req, res, next) {
  req.id = Math.random().toString(36).slice(2);
  next();
}

app.use(requestLogger);
app.use(addTimestamp);
app.use(addRequestId);

app.get('/info', (req, res) => {
  res.json({ method: req.method, path: req.path, timestamp: req.timestamp, requestId: req.id });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /info returns expected fields', code: `const r=__request('GET','/info'); if(!r.body) throw new Error('no body'); if(r.body.method!=='GET') throw new Error('method: '+r.body.method); if(!r.body.timestamp) throw new Error('missing timestamp'); if(!r.body.requestId) throw new Error('missing requestId');` },
            { description: 'Middleware chain runs in order', code: `const r1=__request('GET','/info'); const r2=__request('GET','/info'); if(r1.body.requestId===r2.body.requestId) throw new Error('requestId should be unique per request');` }
          ]
        },
        {
          id: 'ex-2-2', order: 2,
          title: 'Error Handling Middleware',
          description: 'Express has a special convention for error handling: a 4-parameter middleware (err, req, res, next). This is where you centralize all error responses.',
          instructions: `Build a complete error handling setup:

1. Create a helper \`createError(statusCode, message)\` that returns an Error object with a statusCode property
2. Write an \`asyncHandler(fn)\` wrapper that catches async errors and calls next(err)
3. Create a route \`GET /users/:id\` that uses asyncHandler; if id < 1 throw a 400 error; if id > 100 throw a 404 error
4. Write the error handler middleware (4 params) that returns \`{ error: err.message, code: err.statusCode || 500 }\``,
          initialCode: `const express = require('express');
const app = express();

// Creates an error with a status code attached
function createError(statusCode, message) {
}

// Wraps an async route to catch errors and pass to next()
function asyncHandler(fn) {
  return (req, res, next) => {
    // Call fn and catch any promise rejection
  };
}

app.get('/users/:id', asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id);
  // Throw errors for invalid/missing users
  res.json({ userId: id, name: 'Alice' });
}));

// Error handling middleware (must have 4 parameters!)
app.use(function errorHandler(err, req, res, next) {
});

app.listen(3000);`,
          hints: [
            'createError: const err = new Error(message); err.statusCode = statusCode; return err;',
            'asyncHandler: return (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next)',
            'The error handler MUST have exactly 4 parameters to be recognized by Express',
            'Use err.statusCode || 500 to fall back to 500 when no status code is set'
          ],
          solution: `const express = require('express');
const app = express();

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

app.get('/users/:id', asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id);
  if (id < 1) throw createError(400, 'Invalid user ID');
  if (id > 100) throw createError(404, 'User not found');
  res.json({ userId: id, name: 'Alice' });
}));

app.use(function errorHandler(err, req, res, next) {
  res.status(err.statusCode || 500).json({ error: err.message, code: err.statusCode || 500 });
});

app.listen(3000);`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Valid user ID returns 200', code: `const r=await __requestAsync('GET','/users/5'); if(r.status!==200) throw new Error('status '+r.status); if(!r.body||!r.body.userId) throw new Error(JSON.stringify(r.body));` },
            { description: 'ID < 1 returns 400 error', code: `const r=await __requestAsync('GET','/users/0'); if(r.status!==400) throw new Error('should be 400, got '+r.status); if(!r.body||!r.body.error) throw new Error(JSON.stringify(r.body));` },
            { description: 'ID > 100 returns 404 error', code: `const r=await __requestAsync('GET','/users/999'); if(r.status!==404) throw new Error('should be 404, got '+r.status);` }
          ]
        },
        {
          id: 'ex-2-3', order: 3,
          title: 'Validation Middleware',
          description: 'Never trust user input. Validation middleware ensures data integrity before it reaches your business logic.',
          instructions: `Build a reusable validation system:

1. \`requireFields(...fields)\` – middleware factory that checks req.body has all required fields; returns 400 with \`{ error: "Missing fields", missing: [...] }\` if any are missing
2. \`validateTypes(schema)\` – checks each field matches expected type; schema = \`{ name: 'string', age: 'number' }\`; returns 400 with details on type mismatch
3. Apply both to \`POST /register\` which expects \`{ username: string, email: string, age: number }\``,
          initialCode: `const express = require('express');
const app = express();
app.use(express.json());

function requireFields(...fields) {
  return (req, res, next) => {
    // Check all fields exist in req.body
  };
}

function validateTypes(schema) {
  return (req, res, next) => {
    // Check types match schema
    // e.g., schema = { name: 'string', age: 'number' }
  };
}

app.post(
  '/register',
  requireFields('username', 'email', 'age'),
  validateTypes({ username: 'string', email: 'string', age: 'number' }),
  (req, res) => {
    res.status(201).json({ registered: true, ...req.body });
  }
);

app.listen(3000);`,
          hints: [
            'requireFields: const missing = fields.filter(f => req.body[f] === undefined || req.body[f] === null)',
            'If missing.length > 0: return res.status(400).json({ error: "Missing fields", missing })',
            'validateTypes: Object.entries(schema).forEach(([field, type]) => { if (typeof req.body[field] !== type) ... })',
            'Collect ALL type errors, not just the first: const errors = []; then if(errors.length) return res.status(400).json({...})'
          ],
          solution: `const express = require('express');
const app = express();
app.use(express.json());

function requireFields(...fields) {
  return (req, res, next) => {
    const missing = fields.filter(f => req.body == null || req.body[f] == null || req.body[f] === '');
    if (missing.length) return res.status(400).json({ error: 'Missing fields', missing });
    next();
  };
}

function validateTypes(schema) {
  return (req, res, next) => {
    const errors = [];
    Object.entries(schema).forEach(([field, type]) => {
      if (req.body[field] !== undefined && typeof req.body[field] !== type) {
        errors.push({ field, expected: type, got: typeof req.body[field] });
      }
    });
    if (errors.length) return res.status(400).json({ error: 'Type mismatch', errors });
    next();
  };
}

app.post('/register',
  requireFields('username', 'email', 'age'),
  validateTypes({ username: 'string', email: 'string', age: 'number' }),
  (req, res) => res.status(201).json({ registered: true, ...req.body })
);

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Valid body returns 201', code: `const r=__request('POST','/register',{body:{username:'alice',email:'a@b.com',age:25}}); if(r.status!==201) throw new Error('status '+r.status+': '+JSON.stringify(r.body));` },
            { description: 'Missing fields returns 400 with list', code: `const r=__request('POST','/register',{body:{username:'alice'}}); if(r.status!==400) throw new Error('should 400: '+r.status); if(!r.body.missing||!Array.isArray(r.body.missing)) throw new Error(JSON.stringify(r.body));` },
            { description: 'Wrong type returns 400', code: `const r=__request('POST','/register',{body:{username:'alice',email:'a@b.com',age:'twenty'}}); if(r.status!==400) throw new Error('should 400 for wrong type: '+r.status);` }
          ]
        }
      ]
    },

    // ─── CHAPTER 3 ───────────────────────────────────────────
    {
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
    },

    // ─── CHAPTER 4 ───────────────────────────────────────────
    {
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
    },

    // ─── CHAPTER 5 ─── Authentication & Security ─────────────
    {
      id: 'ex-ch-5', order: 5,
      title: 'Authentication & Security',
      description: 'Auth is where most apps are broken. Build password hashing, JWT, role-based access control, and refresh token flows — the right way.',
      exercises: [
        {
          id: 'ex-5-1', order: 1,
          title: 'Password Hashing with bcryptjs',
          description: 'Never store plain-text passwords. bcrypt deliberately slows hashing to make brute-force attacks impractical. Master the hash → store → compare cycle.',
          instructions: `Implement the password management pattern used in every secure app:

1. \`hashPassword(plainPassword)\` — async, returns a bcrypt hash with 12 salt rounds
2. \`verifyPassword(plainPassword, hash)\` — async, returns true/false (never throws — handle errors with try/catch)
3. \`register(users, email, password)\` — async, checks for duplicate email (throw Error "Email already taken"), hashes password, pushes \`{id, email, passwordHash}\` to users array, returns the user (without hash)
4. \`login(users, email, password)\` — async, finds user by email, verifies password, throws "Invalid credentials" if no user or wrong password, returns \`{id, email}\`

Use \`require('bcryptjs')\`.`,
          initialCode: `const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 12;

async function hashPassword(plainPassword) {
}

async function verifyPassword(plainPassword, hash) {
}

async function register(users, email, password) {
  // Check duplicate, hash, push, return user without hash
}

async function login(users, email, password) {
  // Find user, verify, return {id, email}
}`,
          hints: [
            'hashPassword: return bcrypt.hash(plainPassword, SALT_ROUNDS)',
            'verifyPassword: return bcrypt.compare(plainPassword, hash) — wrap in try/catch to return false on error',
            'register: users.find(u => u.email === email) to check duplicate; push {id: users.length+1, email, passwordHash: await hashPassword(password)}',
            'login: if no user found OR verifyPassword returns false, throw new Error(\'Invalid credentials\')',
          ],
          solution: `const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 12;

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function verifyPassword(plainPassword, hash) {
  try { return await bcrypt.compare(plainPassword, hash); } catch(e) { return false; }
}

async function register(users, email, password) {
  if (users.find(u => u.email === email)) throw new Error('Email already taken');
  const passwordHash = await hashPassword(password);
  const user = { id: users.length + 1, email, passwordHash };
  users.push(user);
  return { id: user.id, email: user.email };
}

async function login(users, email, password) {
  const user = users.find(u => u.email === email);
  if (!user || !await verifyPassword(password, user.passwordHash)) throw new Error('Invalid credentials');
  return { id: user.id, email: user.email };
}`,
          testMode: 'async',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'hashPassword produces a bcrypt-style hash', code: `const h=await hashPassword('secret'); if(!h.startsWith('$2b$')) throw new Error('not a bcrypt hash: '+h);` },
            { description: 'verifyPassword returns true for correct password', code: `const h=await hashPassword('mypass'); const ok=await verifyPassword('mypass',h); if(!ok) throw new Error('should verify correct password');` },
            { description: 'verifyPassword returns false for wrong password', code: `const h=await hashPassword('mypass'); const ok=await verifyPassword('wrong',h); if(ok) throw new Error('should reject wrong password');` },
            { description: 'register stores hash and returns user without hash', code: `const users=[]; const u=await register(users,'alice@x.com','pass123'); if(u.email!=='alice@x.com') throw new Error('email: '+u.email); if(u.passwordHash!==undefined) throw new Error('should not expose hash'); if(users[0].passwordHash===undefined) throw new Error('hash must be stored in users array');` },
            { description: 'register rejects duplicate email', code: `const users=[]; await register(users,'a@x.com','p'); let threw=false; try{await register(users,'a@x.com','p2');}catch(e){threw=true; if(!e.message.includes('already'))throw e;} if(!threw) throw new Error('should throw on duplicate');` },
            { description: 'login succeeds with correct credentials', code: `const users=[]; await register(users,'bob@x.com','mypass'); const u=await login(users,'bob@x.com','mypass'); if(u.email!=='bob@x.com') throw new Error('email: '+u.email); if(u.passwordHash!==undefined) throw new Error('no hash in login result');` },
            { description: 'login rejects wrong password', code: `const users=[]; await register(users,'c@x.com','right'); let threw=false; try{await login(users,'c@x.com','wrong');}catch(e){threw=true;} if(!threw) throw new Error('should throw on wrong password');` }
          ]
        },
        {
          id: 'ex-5-2', order: 2,
          title: 'JWT Sign & Verify',
          description: 'JSON Web Tokens are the backbone of stateless authentication. Master signing, verifying, decoding, and the security rules that make them safe.',
          instructions: `Build JWT token utilities using \`require('jsonwebtoken')\`:

1. \`createAccessToken(userId, role, secret, expiresIn = '1h')\` — signs payload \`{userId, role}\` and returns token string
2. \`verifyToken(token, secret)\` — returns payload if valid; returns \`null\` if expired or invalid (never throws)
3. \`decodeWithoutVerify(token)\` — returns the payload claims without checking signature (for debugging/logging — never trust this for auth!)
4. \`isTokenExpired(token)\` — returns true/false by checking the \`exp\` claim in the decoded payload, without needing the secret`,
          initialCode: `const jwt = require('jsonwebtoken');

function createAccessToken(userId, role, secret, expiresIn = '1h') {
}

function verifyToken(token, secret) {
  // Returns payload or null — never throws
}

function decodeWithoutVerify(token) {
  // Decode only — no signature check
}

function isTokenExpired(token) {
  // Check exp claim, no secret needed
}`,
          hints: [
            'createAccessToken: jwt.sign({ userId, role }, secret, { expiresIn })',
            'verifyToken: wrap jwt.verify() in try/catch — return payload on success, null on any error',
            'decodeWithoutVerify: jwt.decode(token) — returns the payload object or null',
            'isTokenExpired: const p = jwt.decode(token); if (!p || !p.exp) return false; return Date.now()/1000 > p.exp',
          ],
          solution: `const jwt = require('jsonwebtoken');

function createAccessToken(userId, role, secret, expiresIn = '1h') {
  return jwt.sign({ userId, role }, secret, { expiresIn });
}

function verifyToken(token, secret) {
  try { return jwt.verify(token, secret); } catch(e) { return null; }
}

function decodeWithoutVerify(token) {
  return jwt.decode(token);
}

function isTokenExpired(token) {
  const p = jwt.decode(token);
  if (!p || !p.exp) return false;
  return Math.floor(Date.now() / 1000) > p.exp;
}`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'createAccessToken returns a JWT string', code: `const t=createAccessToken(42,'admin','secret'); if(typeof t!=='string') throw new Error('should be string'); if(t.split('.').length!==3) throw new Error('should be 3 parts: '+t);` },
            { description: 'verifyToken returns payload for valid token', code: `const t=createAccessToken(7,'user','mysecret'); const p=verifyToken(t,'mysecret'); if(!p||p.userId!==7) throw new Error('userId: '+(p&&p.userId)); if(p.role!=='user') throw new Error('role: '+p.role);` },
            { description: 'verifyToken returns null for wrong secret', code: `const t=createAccessToken(1,'user','secret1'); const p=verifyToken(t,'secret2'); if(p!==null) throw new Error('should return null for wrong secret, got: '+JSON.stringify(p));` },
            { description: 'decodeWithoutVerify reads claims without secret', code: `const t=createAccessToken(99,'moderator','anysecret'); const p=decodeWithoutVerify(t); if(!p||p.userId!==99) throw new Error('userId: '+(p&&p.userId)); if(p.role!=='moderator') throw new Error('role: '+p.role);` },
            { description: 'isTokenExpired returns false for fresh token', code: `const t=createAccessToken(1,'user','s'); if(isTokenExpired(t)!==false) throw new Error('fresh token should not be expired');` }
          ]
        },
        {
          id: 'ex-5-3', order: 3,
          title: 'Auth Middleware + Protected Routes',
          description: 'Middleware is where authentication lives in Express. Build a reusable authenticate middleware that gates access and attaches the user to req.',
          instructions: `Build a complete JWT authentication system:

1. \`authenticate\` — middleware that reads \`Authorization: Bearer <token>\` header, verifies with \`SECRET\`, attaches decoded payload to \`req.user\`, calls \`next()\`. Returns 401 if no header, wrong format, or invalid/expired token.
2. Routes:
   - \`POST /auth/login\` — accepts \`{ username, password }\` in body. If password === 'pass123' (any username), return \`{ token }\` signed with SECRET. Otherwise 401.
   - \`GET /profile\` — protected by authenticate, returns \`req.user\`
   - \`GET /public\` — open to everyone, returns \`{ message: 'anyone can see this' }\`

Use \`const SECRET = 'course-secret'\` and \`require('jsonwebtoken')\`.`,
          initialCode: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'course-secret';

function authenticate(req, res, next) {
  // Read Authorization header, verify token, attach to req.user
}

app.post('/auth/login', (req, res) => {
  // Validate, sign token, return it
});

app.get('/profile', authenticate, (req, res) => {
  // Return req.user
});

app.get('/public', (req, res) => {
  // Open route
});

app.listen(3000);`,
          hints: [
            'authenticate: const auth = req.headers.authorization; if (!auth || !auth.startsWith(\'Bearer \')) return res.status(401).json({error: \'No token\'})',
            'verifyToken: try { req.user = jwt.verify(token, SECRET); next(); } catch(e) { res.status(401).json({error: e.message}) }',
            'POST /auth/login: const { username, password } = req.body || {}; if (password !== \'pass123\') return res.status(401)...',
            'jwt.sign({ username }, SECRET, { expiresIn: \'1h\' }) — sign with the username in the payload',
          ],
          solution: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'course-secret';

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(auth.split(' ')[1], SECRET);
    next();
  } catch(e) {
    res.status(401).json({ error: e.message });
  }
}

app.post('/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || password !== 'pass123') return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ username }, SECRET, { expiresIn: '1h' });
  res.json({ token });
});

app.get('/profile', authenticate, (req, res) => res.json(req.user));

app.get('/public', (req, res) => res.json({ message: 'anyone can see this' }));

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'POST /auth/login returns token for valid password', code: `const r=__request('POST','/auth/login',{body:{username:'alice',password:'pass123'}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.token) throw new Error('no token: '+JSON.stringify(r.body));` },
            { description: 'POST /auth/login rejects wrong password', code: `const r=__request('POST','/auth/login',{body:{username:'alice',password:'wrong'}}); if(r.status!==401) throw new Error('should 401: '+r.status);` },
            { description: 'GET /profile works with valid token', code: `const login=__request('POST','/auth/login',{body:{username:'bob',password:'pass123'}}); const token=login.body.token; const r=__request('GET','/profile',{headers:{authorization:'Bearer '+token}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.username) throw new Error(JSON.stringify(r.body));` },
            { description: 'GET /profile rejects missing token', code: `const r=__request('GET','/profile'); if(r.status!==401) throw new Error('should 401 without token: '+r.status);` },
            { description: 'GET /profile rejects invalid token', code: `const r=__request('GET','/profile',{headers:{authorization:'Bearer bad.token.here'}}); if(r.status!==401) throw new Error('should 401 invalid token: '+r.status);` },
            { description: 'GET /public is open', code: `const r=__request('GET','/public'); if(r.status!==200) throw new Error('public should be 200: '+r.status); if(!r.body.message) throw new Error(JSON.stringify(r.body));` }
          ]
        },
        {
          id: 'ex-5-4', order: 4,
          title: 'Role-Based Access Control (RBAC)',
          description: 'Authentication tells you who the user is. Authorization tells you what they can do. Build a requireRole middleware that enforces permissions at the route level.',
          instructions: `Extend the auth system with role-based access control:

1. Reuse \`authenticate\` from the previous exercise (verify JWT, attach \`req.user\`)
2. \`requireRole(...allowedRoles)\` — returns middleware that:
   - Calls \`next()\` if \`req.user.role\` is in allowedRoles
   - Returns 403 \`{ error: 'Forbidden' }\` if role doesn't match
   - Returns 401 if no \`req.user\` (not authenticated)
3. Routes with these role rules:
   - \`POST /auth/login\` — public, signs token with \`{ username, role }\` from body (default role: 'user')
   - \`GET /dashboard\` — requires authenticate (any logged-in user)
   - \`GET /admin\` — requires authenticate + requireRole('admin')
   - \`GET /reports\` — requires authenticate + requireRole('admin', 'manager')`,
          initialCode: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'rbac-secret';

function authenticate(req, res, next) {
  // Same as before — verify token, set req.user
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    // Check req.user exists and role is allowed
  };
}

app.post('/auth/login', (req, res) => {
  // Sign token with { username, role } — role comes from body or defaults to 'user'
});

app.get('/dashboard', authenticate, (req, res) => {
  res.json({ message: 'Welcome ' + (req.user && req.user.username) });
});

app.get('/admin', authenticate, requireRole('admin'), (req, res) => {
  res.json({ secret: 'admin panel' });
});

app.get('/reports', authenticate, requireRole('admin', 'manager'), (req, res) => {
  res.json({ data: 'reports' });
});

app.listen(3000);`,
          hints: [
            'authenticate: same pattern as ex-5-3 — read Bearer token, jwt.verify, set req.user, next()',
            'requireRole: return (req, res, next) => { if (!req.user) return res.status(401)...; if (!allowedRoles.includes(req.user.role)) return res.status(403)...; next(); }',
            'Login: const { username, role = \'user\' } = req.body || {}; jwt.sign({ username, role }, SECRET, ...)',
          ],
          solution: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'rbac-secret';

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(auth.split(' ')[1], SECRET); next(); }
  catch(e) { res.status(401).json({ error: e.message }); }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (!allowedRoles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

app.post('/auth/login', (req, res) => {
  const { username, role = 'user' } = req.body || {};
  if (!username) return res.status(400).json({ error: 'Username required' });
  res.json({ token: jwt.sign({ username, role }, SECRET, { expiresIn: '1h' }) });
});

app.get('/dashboard', authenticate, (req, res) => res.json({ message: 'Welcome ' + req.user.username }));
app.get('/admin', authenticate, requireRole('admin'), (req, res) => res.json({ secret: 'admin panel' }));
app.get('/reports', authenticate, requireRole('admin', 'manager'), (req, res) => res.json({ data: 'reports' }));

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Admin can access /admin', code: `const l=__request('POST','/auth/login',{body:{username:'a',role:'admin'}}); const t=l.body.token; const r=__request('GET','/admin',{headers:{authorization:'Bearer '+t}}); if(r.status!==200) throw new Error('admin should access /admin: '+r.status);` },
            { description: 'User role blocked from /admin (403)', code: `const l=__request('POST','/auth/login',{body:{username:'u',role:'user'}}); const t=l.body.token; const r=__request('GET','/admin',{headers:{authorization:'Bearer '+t}}); if(r.status!==403) throw new Error('user should get 403: '+r.status);` },
            { description: 'Manager can access /reports', code: `const l=__request('POST','/auth/login',{body:{username:'m',role:'manager'}}); const t=l.body.token; const r=__request('GET','/reports',{headers:{authorization:'Bearer '+t}}); if(r.status!==200) throw new Error('manager should access reports: '+r.status);` },
            { description: 'Unauthenticated request gets 401', code: `const r=__request('GET','/admin'); if(r.status!==401) throw new Error('no token should get 401: '+r.status);` },
            { description: 'Any authenticated user can access /dashboard', code: `const l=__request('POST','/auth/login',{body:{username:'viewer',role:'user'}}); const t=l.body.token; const r=__request('GET','/dashboard',{headers:{authorization:'Bearer '+t}}); if(r.status!==200) throw new Error('any user should access dashboard: '+r.status);` }
          ]
        },
        {
          id: 'ex-5-5', order: 5,
          title: 'Refresh Token Pattern',
          description: 'Short-lived access tokens are secure, but annoying if users log out every 15 minutes. Refresh tokens solve this — a long-lived secret that can issue new access tokens without re-authenticating.',
          instructions: `Build a token refresh system:

1. \`POST /auth/login\` — returns \`{ accessToken, refreshToken }\`. Access token expires in '15m', refresh token is a random string stored in an in-memory Set.
2. \`POST /auth/refresh\` — body: \`{ refreshToken }\`. If refresh token is in the store: issue new accessToken, return \`{ accessToken }\`. If not found: 401 \`{ error: 'Invalid refresh token' }\`.
3. \`POST /auth/logout\` — body: \`{ refreshToken }\`. Removes it from the store. Returns 204.
4. \`GET /me\` — protected (authenticate middleware), returns \`req.user\`.

Use a \`const refreshTokenStore = new Set()\` for storage. Generate refresh tokens with \`Math.random().toString(36).slice(2)\`.`,
          initialCode: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'refresh-secret';
const refreshTokenStore = new Set();

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(auth.split(' ')[1], SECRET); next(); }
  catch(e) { res.status(401).json({ error: e.message }); }
}

app.post('/auth/login', (req, res) => {
  const { username } = req.body || {};
  // Issue accessToken (15m) + refreshToken (random string, stored in Set)
});

app.post('/auth/refresh', (req, res) => {
  // Check refreshToken in store, issue new accessToken
});

app.post('/auth/logout', (req, res) => {
  // Remove refreshToken from store, return 204
});

app.get('/me', authenticate, (req, res) => res.json(req.user));

app.listen(3000);`,
          hints: [
            'Login: const refreshToken = Math.random().toString(36).slice(2); refreshTokenStore.add(refreshToken)',
            'Refresh: if (!refreshTokenStore.has(body.refreshToken)) return res.status(401)...',
            'Issue new accessToken: decode the old one is NOT needed — just re-sign with the username from the body or from the stored data',
            'Logout: refreshTokenStore.delete(req.body.refreshToken); res.status(204).send()',
          ],
          solution: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'refresh-secret';
const refreshTokenStore = new Set();

function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(auth.split(' ')[1], SECRET); next(); }
  catch(e) { res.status(401).json({ error: e.message }); }
}

app.post('/auth/login', (req, res) => {
  const { username } = req.body || {};
  if (!username) return res.status(400).json({ error: 'Username required' });
  const accessToken = jwt.sign({ username }, SECRET, { expiresIn: '15m' });
  const refreshToken = Math.random().toString(36).slice(2);
  refreshTokenStore.add(refreshToken);
  res.json({ accessToken, refreshToken });
});

app.post('/auth/refresh', (req, res) => {
  const { refreshToken, username } = req.body || {};
  if (!refreshToken || !refreshTokenStore.has(refreshToken)) return res.status(401).json({ error: 'Invalid refresh token' });
  const accessToken = jwt.sign({ username: username || 'user' }, SECRET, { expiresIn: '15m' });
  res.json({ accessToken });
});

app.post('/auth/logout', (req, res) => {
  const { refreshToken } = req.body || {};
  if (refreshToken) refreshTokenStore.delete(refreshToken);
  res.status(204).send();
});

app.get('/me', authenticate, (req, res) => res.json(req.user));

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'Login returns both tokens', code: `const r=__request('POST','/auth/login',{body:{username:'alice'}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.accessToken) throw new Error('no accessToken'); if(!r.body.refreshToken) throw new Error('no refreshToken');` },
            { description: 'Refresh issues new access token', code: `const l=__request('POST','/auth/login',{body:{username:'bob'}}); const r=__request('POST','/auth/refresh',{body:{refreshToken:l.body.refreshToken,username:'bob'}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.accessToken) throw new Error('no accessToken in refresh response');` },
            { description: 'Refresh rejects invalid refresh token', code: `const r=__request('POST','/auth/refresh',{body:{refreshToken:'bogus123'}}); if(r.status!==401) throw new Error('should 401 for bad refresh token: '+r.status);` },
            { description: 'Logout removes refresh token', code: `const l=__request('POST','/auth/login',{body:{username:'eve'}}); const rt=l.body.refreshToken; __request('POST','/auth/logout',{body:{refreshToken:rt}}); const r=__request('POST','/auth/refresh',{body:{refreshToken:rt}}); if(r.status!==401) throw new Error('should 401 after logout: '+r.status);` },
            { description: 'Logout returns 204', code: `const r=__request('POST','/auth/logout',{body:{refreshToken:'any'}}); if(r.status!==204) throw new Error('logout should return 204: '+r.status);` }
          ]
        },
        {
          id: 'ex-5-6', order: 6,
          title: 'Token Introspection Endpoint',
          description: 'Token introspection (RFC 7662) lets a resource server ask an authorization server "is this token still valid?" — without needing the secret. Essential for microservices and OAuth2 setups.',
          instructions: `Build a token introspection API:

1. \`POST /oauth/token\` — body: \`{ clientId, username }\`. Issues an access token (1h), stores \`{ token, clientId, username, issuedAt }\` in a \`tokenStore\` Map keyed by the token string.
2. \`POST /oauth/introspect\` — body: \`{ token }\`. Looks up in tokenStore. Returns:
   - If found and not expired: \`{ active: true, sub: username, client_id: clientId, exp, iat }\`
   - If not found or expired: \`{ active: false }\`
3. \`POST /oauth/revoke\` — body: \`{ token }\`. Removes from tokenStore. Returns 200 \`{ revoked: true }\`.

Use \`require('jsonwebtoken')\` and \`const tokenStore = new Map()\`.`,
          initialCode: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'oauth-secret';
const tokenStore = new Map();

app.post('/oauth/token', (req, res) => {
  // Issue token, store metadata, return { access_token, token_type, expires_in }
});

app.post('/oauth/introspect', (req, res) => {
  // Look up token, check expiry, return { active, sub, ... } or { active: false }
});

app.post('/oauth/revoke', (req, res) => {
  // Remove from store, return { revoked: true }
});

app.listen(3000);`,
          hints: [
            'Issue token: const token = jwt.sign({ sub: username, client_id: clientId }, SECRET, { expiresIn: \'1h\' })',
            'Store: tokenStore.set(token, { clientId, username, issuedAt: Date.now() })',
            'Introspect: const meta = tokenStore.get(body.token); if (!meta) return { active: false }',
            'Decode to get exp/iat: const decoded = jwt.decode(body.token); return { active: true, sub: meta.username, exp: decoded.exp, ... }',
          ],
          solution: `const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
app.use(express.json());

const SECRET = 'oauth-secret';
const tokenStore = new Map();

app.post('/oauth/token', (req, res) => {
  const { clientId, username } = req.body || {};
  if (!clientId || !username) return res.status(400).json({ error: 'clientId and username required' });
  const token = jwt.sign({ sub: username, client_id: clientId }, SECRET, { expiresIn: '1h' });
  tokenStore.set(token, { clientId, username, issuedAt: Date.now() });
  res.json({ access_token: token, token_type: 'Bearer', expires_in: 3600 });
});

app.post('/oauth/introspect', (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.json({ active: false });
  const meta = tokenStore.get(token);
  if (!meta) return res.json({ active: false });
  const decoded = jwt.decode(token);
  if (!decoded || (decoded.exp && Math.floor(Date.now()/1000) > decoded.exp)) return res.json({ active: false });
  res.json({ active: true, sub: meta.username, client_id: meta.clientId, exp: decoded.exp, iat: decoded.iat });
});

app.post('/oauth/revoke', (req, res) => {
  const { token } = req.body || {};
  if (token) tokenStore.delete(token);
  res.json({ revoked: true });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'POST /oauth/token issues a token', code: `const r=__request('POST','/oauth/token',{body:{clientId:'app1',username:'alice'}}); if(r.status!==200) throw new Error('status: '+r.status); if(!r.body.access_token) throw new Error('no access_token'); if(r.body.token_type!=='Bearer') throw new Error('token_type: '+r.body.token_type);` },
            { description: 'POST /oauth/introspect returns active for valid token', code: `const t=__request('POST','/oauth/token',{body:{clientId:'app1',username:'bob'}}); const i=__request('POST','/oauth/introspect',{body:{token:t.body.access_token}}); if(!i.body.active) throw new Error('should be active: '+JSON.stringify(i.body)); if(i.body.sub!=='bob') throw new Error('sub: '+i.body.sub);` },
            { description: 'POST /oauth/introspect returns active:false for unknown token', code: `const r=__request('POST','/oauth/introspect',{body:{token:'not-a-real-token'}}); if(r.body.active!==false) throw new Error('should be inactive: '+JSON.stringify(r.body));` },
            { description: 'POST /oauth/revoke removes token', code: `const t=__request('POST','/oauth/token',{body:{clientId:'app1',username:'carol'}}); const tok=t.body.access_token; __request('POST','/oauth/revoke',{body:{token:tok}}); const i=__request('POST','/oauth/introspect',{body:{token:tok}}); if(i.body.active!==false) throw new Error('revoked token should be inactive');` }
          ]
        }
      ]
    },

    // ─── CHAPTER 6 ─── API Design ────────────────────────────
    {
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
    },

    // ─── CHAPTER 7 ─── Production Patterns ───────────────────
    {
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
    },

    // ─── Chapter 8: Node.js Internals ────────────────────────────────────────
    {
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
    },

    // ─── Chapter 9: Architecture Patterns ───────────────────────────────────
    {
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
    },

    // ─── Chapter 10: OIDC Fundamentals ──────────────────────────────────────
    {
      id: 'express-ch10',
      title: 'OIDC Fundamentals',
      description: 'OpenID Connect (OIDC) is how modern apps handle login via Google, GitHub, Okta, etc. It\'s built on OAuth 2.0 but adds identity. Understanding OIDC unlocks SSO, enterprise auth, and multi-tenant apps. This chapter demystifies the flows, tokens, and the discovery protocol that ties it all together.',
      order: 10,
      exercises: [
        {
          id: 'ex-10-1', order: 1,
          title: 'PKCE Code Generation',
          description: 'PKCE (Proof Key for Code Exchange, pronounced "pixy") prevents authorization code interception attacks in public clients (SPAs, mobile apps). The concept: generate a random secret (verifier), transform it (challenge), send the challenge when starting login, prove the secret when exchanging the code. This exercise builds both halves.',
          instructions: `Implement the PKCE helpers:

**\`generateVerifier()\`** — returns a 43-character random alphanumeric string (URL-safe characters: A-Z, a-z, 0-9, -, _, ~)

**\`generateChallenge(verifier)\`** — for our simplified implementation without crypto.subtle, use this formula:
- Reverse the verifier string
- Base64-encode it using \`btoa()\`
- Replace \`+\` with \`-\`, \`/\` with \`_\`, remove \`=\` padding
- Return the result

This is a simplified version of the real SHA-256 based PKCE — the real one uses \`crypto.subtle.digest('SHA-256', ...)\`. Our version tests the same structural concepts.

**\`createPKCEPair()\`** — returns \`{ verifier, challenge }\`

Verify the implementation:
- \`verifier.length\` should be exactly 43
- \`challenge\` should be a non-empty string with no \`+\`, \`/\`, or \`=\` characters`,
          initialCode: `// PKCE Code Generation (simplified — uses btoa instead of SHA-256)
// Real PKCE uses crypto.subtle.digest('SHA-256', verifier) but concepts are the same

const PKCE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_~';

function generateVerifier() {
  // return a 43-char string using PKCE_CHARS
}

function generateChallenge(verifier) {
  // simplified: reverse, btoa, make URL-safe
}

function createPKCEPair() {
  // return { verifier, challenge }
}`,
          hints: [
            'generateVerifier: Array.from({length:43}, () => PKCE_CHARS[Math.floor(Math.random()*PKCE_CHARS.length)]).join(\'\')',
            'generateChallenge: btoa(verifier.split(\'\').reverse().join(\'\'))',
            'Make URL-safe: .replace(/\\+/g,\'-\').replace(/\\//g,\'_\').replace(/=/g,\'\')',
            'createPKCEPair: const verifier = generateVerifier(); return { verifier, challenge: generateChallenge(verifier) }'
          ],
          solution: `const PKCE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_~';

function generateVerifier() {
  return Array.from({ length: 43 }, () => PKCE_CHARS[Math.floor(Math.random() * PKCE_CHARS.length)]).join('');
}

function generateChallenge(verifier) {
  return btoa(verifier.split('').reverse().join('')).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=/g, '');
}

function createPKCEPair() {
  const verifier = generateVerifier();
  return { verifier, challenge: generateChallenge(verifier) };
}`,
          testMode: 'sync',
          tests: [
            { description: 'generateVerifier returns 43-char string', code: `const v=generateVerifier(); if(v.length!==43) throw new Error('expected 43 chars, got: '+v.length);` },
            { description: 'generateVerifier uses only valid PKCE chars', code: `const v=generateVerifier(); if(/[^A-Za-z0-9\\-_~]/.test(v)) throw new Error('invalid chars in verifier: '+v);` },
            { description: 'generateChallenge returns non-empty string', code: `const c=generateChallenge('test-verifier-abc'); if(!c||typeof c!=='string'||c.length===0) throw new Error('empty challenge');` },
            { description: 'generateChallenge has no +, /, or = chars', code: `const c=generateChallenge('testverifiertestverifiertestverifiertestverif'); if(/[+/=]/.test(c)) throw new Error('challenge not URL-safe: '+c);` },
            { description: 'createPKCEPair returns verifier and challenge', code: `const {verifier,challenge}=createPKCEPair(); if(!verifier||!challenge) throw new Error('missing fields: '+JSON.stringify({verifier,challenge}));` },
            { description: 'each createPKCEPair call produces unique verifier', code: `const a=createPKCEPair(); const b=createPKCEPair(); if(a.verifier===b.verifier) throw new Error('verifiers should be unique');` }
          ]
        },
        {
          id: 'ex-10-2', order: 2,
          title: 'JWT Claims Validation',
          description: 'When your app receives an OIDC ID token, you can\'t just trust the payload. You must verify the claims. Wrong issuer? Reject. Expired? Reject. Wrong audience? Reject. Nonce mismatch? Reject. This exercise builds the validation logic that\'s the heart of every OIDC client.',
          instructions: `Write a \`validateClaims(payload, options)\` function that validates an OIDC JWT payload:

**Rules to implement:**
1. \`iss\` (issuer) — must equal \`options.issuer\`. Error: \`'invalid issuer'\`
2. \`aud\` (audience) — payload.aud must equal or include \`options.clientId\`. Error: \`'invalid audience'\`
3. \`exp\` (expiry) — must be a Unix timestamp > \`options.now\` (default: Date.now()/1000). Error: \`'token expired'\`
4. \`nonce\` — if \`options.nonce\` is provided, payload.nonce must match. Error: \`'invalid nonce'\`

The function should:
- Throw an Error with the appropriate message on failure
- Return \`true\` on success
- Check in order: iss → aud → exp → nonce`,
          initialCode: `function validateClaims(payload, options = {}) {
  // Validate issuer
  
  // Validate audience (aud can be string or array)
  
  // Validate expiry (payload.exp > now)
  
  // Validate nonce (only if options.nonce provided)
  
  return true;
}`,
          hints: [
            'iss check: if(payload.iss !== options.issuer) throw new Error(\'invalid issuer\')',
            'aud check: const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud]; if(!aud.includes(options.clientId)) throw',
            'exp check: const now = options.now ?? Date.now()/1000; if(payload.exp <= now) throw',
            'nonce check: if(options.nonce && payload.nonce !== options.nonce) throw'
          ],
          solution: `function validateClaims(payload, options = {}) {
  if (payload.iss !== options.issuer) throw new Error('invalid issuer');
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(options.clientId)) throw new Error('invalid audience');
  const now = options.now ?? Date.now() / 1000;
  if (payload.exp <= now) throw new Error('token expired');
  if (options.nonce && payload.nonce !== options.nonce) throw new Error('invalid nonce');
  return true;
}`,
          testMode: 'sync',
          tests: [
            { description: 'valid claims return true', code: `const ok=validateClaims({iss:'https://auth.example.com',aud:'myapp',exp:9999999999,nonce:'abc'},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000,nonce:'abc'}); if(ok!==true) throw new Error('expected true');` },
            { description: 'wrong issuer throws "invalid issuer"', code: `try{validateClaims({iss:'https://evil.com',aud:'myapp',exp:9999999999},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000});}catch(e){if(e.message!=='invalid issuer') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` },
            { description: 'wrong audience throws "invalid audience"', code: `try{validateClaims({iss:'https://auth.example.com',aud:'other',exp:9999999999},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000});}catch(e){if(e.message!=='invalid audience') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` },
            { description: 'expired token throws "token expired"', code: `try{validateClaims({iss:'https://auth.example.com',aud:'myapp',exp:1000},{issuer:'https://auth.example.com',clientId:'myapp',now:9999999999});}catch(e){if(e.message!=='token expired') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` },
            { description: 'array audience works when clientId included', code: `const ok=validateClaims({iss:'https://auth.example.com',aud:['myapp','other'],exp:9999999999},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000}); if(ok!==true) throw new Error('array aud should work');` },
            { description: 'wrong nonce throws "invalid nonce"', code: `try{validateClaims({iss:'https://auth.example.com',aud:'myapp',exp:9999999999,nonce:'wrong'},{issuer:'https://auth.example.com',clientId:'myapp',now:1000000000,nonce:'expected'});}catch(e){if(e.message!=='invalid nonce') throw new Error('wrong message: '+e.message); return;} throw new Error('should have thrown');` }
          ]
        },
        {
          id: 'ex-10-3', order: 3,
          title: 'OIDC Discovery Provider',
          description: 'Every OIDC provider publishes a discovery document at \`/.well-known/openid-configuration\`. It\'s just JSON telling clients: "here\'s my authorization endpoint, here\'s my token endpoint, here\'s my public keys URL, here\'s what I support." Building one from scratch is the best way to understand what all those fields actually mean.',
          instructions: `Build an Express app that acts as a mini OIDC discovery provider:

**Config:** Define a \`ISSUER = 'https://auth.myapp.com'\`

**\`GET /.well-known/openid-configuration\`** returns:
\`\`\`json
{
  "issuer": "https://auth.myapp.com",
  "authorization_endpoint": "https://auth.myapp.com/authorize",
  "token_endpoint": "https://auth.myapp.com/token",
  "userinfo_endpoint": "https://auth.myapp.com/userinfo",
  "jwks_uri": "https://auth.myapp.com/.well-known/jwks.json",
  "response_types_supported": ["code"],
  "subject_types_supported": ["public"],
  "id_token_signing_alg_values_supported": ["RS256"],
  "scopes_supported": ["openid", "profile", "email"],
  "claims_supported": ["sub", "iss", "aud", "exp", "iat", "email", "name"],
  "code_challenge_methods_supported": ["S256"]
}
\`\`\`

**\`GET /authorize\`** — returns \`{ message: 'Authorization endpoint', query: req.query }\`

**\`GET /token\`** — returns \`{ message: 'Token endpoint' }\`

The discovery document must be dynamically built from the ISSUER constant (all URLs derive from it).`,
          initialCode: `const express = require('express');
const app = express();

const ISSUER = 'https://auth.myapp.com';

app.get('/.well-known/openid-configuration', (req, res) => {
  // return the OIDC discovery document using ISSUER
});

app.get('/authorize', (req, res) => {
  // return { message: 'Authorization endpoint', query: req.query }
});

app.get('/token', (req, res) => {
  // return { message: 'Token endpoint' }
});

app.listen(3000);`,
          hints: [
            'Build all URLs from ISSUER: authorization_endpoint: ISSUER + \'/authorize\'',
            'response_types_supported and other array fields are static',
            'id_token_signing_alg_values_supported: ["RS256"] — RS256 is the standard for OIDC',
            'code_challenge_methods_supported: ["S256"] — this is what PKCE uses'
          ],
          solution: `const express = require('express');
const app = express();

const ISSUER = 'https://auth.myapp.com';

app.get('/.well-known/openid-configuration', (req, res) => {
  res.json({
    issuer: ISSUER,
    authorization_endpoint: ISSUER + '/authorize',
    token_endpoint: ISSUER + '/token',
    userinfo_endpoint: ISSUER + '/userinfo',
    jwks_uri: ISSUER + '/.well-known/jwks.json',
    response_types_supported: ['code'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
    scopes_supported: ['openid', 'profile', 'email'],
    claims_supported: ['sub', 'iss', 'aud', 'exp', 'iat', 'email', 'name'],
    code_challenge_methods_supported: ['S256']
  });
});

app.get('/authorize', (req, res) => {
  res.json({ message: 'Authorization endpoint', query: req.query });
});

app.get('/token', (req, res) => {
  res.json({ message: 'Token endpoint' });
});

app.listen(3000);`,
          testMode: 'sync',
          sandboxSetup: MOCK_EXPRESS_SETUP,
          tests: [
            { description: 'GET /.well-known/openid-configuration returns 200', code: `const r=__request('GET','/.well-known/openid-configuration'); if(r.status!==200) throw new Error('status: '+r.status);` },
            { description: 'Discovery doc has correct issuer', code: `const r=__request('GET','/.well-known/openid-configuration'); if(r.body.issuer!=='https://auth.myapp.com') throw new Error('issuer: '+r.body.issuer);` },
            { description: 'Discovery doc has authorization_endpoint', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!r.body.authorization_endpoint||!r.body.authorization_endpoint.includes('/authorize')) throw new Error('auth endpoint: '+r.body.authorization_endpoint);` },
            { description: 'Discovery doc has token_endpoint', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!r.body.token_endpoint||!r.body.token_endpoint.includes('/token')) throw new Error('token endpoint: '+r.body.token_endpoint);` },
            { description: 'Discovery doc has jwks_uri', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!r.body.jwks_uri||!r.body.jwks_uri.includes('jwks')) throw new Error('jwks_uri: '+r.body.jwks_uri);` },
            { description: 'scopes_supported includes openid', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!Array.isArray(r.body.scopes_supported)||!r.body.scopes_supported.includes('openid')) throw new Error('scopes: '+JSON.stringify(r.body.scopes_supported));` },
            { description: 'code_challenge_methods_supported includes S256', code: `const r=__request('GET','/.well-known/openid-configuration'); if(!Array.isArray(r.body.code_challenge_methods_supported)||!r.body.code_challenge_methods_supported.includes('S256')) throw new Error('pkce methods: '+JSON.stringify(r.body.code_challenge_methods_supported));` },
            { description: 'GET /authorize returns message', code: `const r=__request('GET','/authorize'); if(!r.body.message||!r.body.message.includes('Authorization')) throw new Error('body: '+JSON.stringify(r.body));` }
          ]
        },
        // ─── Chapter 11: DOM & Events
        {
          id: 'ex-ch-11', order: 11,
          title: 'DOM & Events',
          description: 'Work with the DOM in pure JavaScript: select elements, add event listeners, handle forms, and create animations.',
          exercises: [
            {
              id: 'js-11-1', order: 1,
              title: 'Select Element & Modify Content',
              description: 'Use querySelector to select an element and modify its innerText.',
              topic: 'DOM Selection',
              solutionCode: `
// Student Solution: Select & Modify Content
const target = globalThis.document.getElementById('target');
if (target) {
  target.innerText = 'Modified by student';
}
`,
              tests: [
                { description: 'content was modified', code: `const r=__request('GET','/dom'); if(JSON.stringify(r.body) !== 'Modified by student') throw new Error('Expected Modified by student, got: '+JSON.stringify(r.body));` },
              ],
            },
            {
              id: 'js-11-2', order: 2,
              title: 'Event Listeners & DOM Traversal',
              description: 'Add event listeners and use parentElement to traverse the DOM.',
              topic: 'Events & Traversal',
              solutionCode: `
// Student Solution: Event Listeners & Traversal
const button = globalThis.document.getElementById('myBtn');
if (button) {
  globalThis.__domState['#myBtn'].parentElement = globalThis.document.getElementById('container');
}
`,
              tests: [
                { description: 'event fired successfully', code: `const r=__request('GET','/dom/events'); if(!r.body.includes('clicked')) throw new Error('Expected clicked, got: '+r.body);` },
              ],
            },
            {
              id: 'js-11-3', order: 3,
              title: 'Form Input Handling',
              description: 'Handle form input values and submit events.',
              topic: 'Form Handling',
              solutionCode: `
// Student Solution: Form Input Handling
const input = globalThis.document.getElementById('username');
if (input) {
  input.value = 'JohnDoe';
}
`,
              tests: [
                { description: 'form value captured', code: `const r=__request('GET','/form'); if(JSON.stringify(r.body) !== 'JohnDoe') throw new Error('Expected JohnDoe, got: '+JSON.stringify(r.body));` },
              ],
            },
            {
              id: 'js-11-4', order: 4,
              title: 'Animation & Timing',
              description: 'Use setTimeout and CSS transitions for animations.',
              topic: 'Animation',
              solutionCode: `
// Student Solution: Animation & Timing
const element = globalThis.document.getElementById('animated');
if (element) {
  element.style.transition = 'transform 0.3s ease';
  element.style.transform = 'translateX(100px)';
  globalThis.__domState['#animated'].style.transform = 'translateX(100px)';
}
setTimeout(() => {
  console.log('Animation complete');
}, 300);
`,
              tests: [
                { description: 'animation executed', code: `const r=__request('GET','/animation'); if(!r.body.includes('translateX(100px)') || !r.body.includes('Animation complete')) throw new Error('Expected transform and "Animation complete", got: '+JSON.stringify(r.body));` },
              ],
            },
          ],
        }
      ]
    }
  ]
};

// Merge new modular chapters into the express course
const expressCourseWithNewChapters = {
  ...expressCourse,
  chapters: [...expressCourse.chapters, ...EXPRESS_NEW_CHAPTERS]
};

module.exports = { javascriptCourse, expressCourse: expressCourseWithNewChapters };
