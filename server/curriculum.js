// ============================================================
//  Full Curriculum – JavaScript Mastery & Express.js Mastery
//  Designed to train developers to senior level
// ============================================================

const MOCK_EXPRESS_SETUP = `
const __routes = {};
const __middleware = [];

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
const require = function(mod) {
  if (mod === 'express') return __expressFactory;
  if (mod === 'path') return { join: (...a) => a.join('/'), resolve: (...a) => '/'+a.join('/') };
  throw new Error('Module "' + mod + '" unavailable in sandbox. Only "express" is supported.');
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
  const res = {
    _status: 200,
    status: function(c) { this._status = c; return this; },
    json:   function(d) { body = d; status = this._status; return this; },
    send:   function(d) { body = d; status = this._status; return this; },
    set:    function()  { return this; },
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
  return { req, res, result: function() { return { status: status, body: body }; } };
}

// Synchronous request simulator.
// Runs full middleware + route handler chain. Skips 4-param (error) handlers in
// normal flow; on next(err) or a thrown error, hands off to the first error handler.
function __request(method, path, options) {
  method = method.toUpperCase();
  const route = __findRoute(method, path);
  if (!route) return { status: 404, body: { error: 'No route: ' + method + ' ' + path } };
  const ctx = __makeCtx(method, path, route.params, options);
  const normal = __middleware.filter(h => h.length < 4).concat(route.handlers.filter(h => h.length < 4));
  const errors = __middleware.filter(h => h.length >= 4).concat(route.handlers.filter(h => h.length >= 4));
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
async function __requestAsync(method, path, options) {
  method = method.toUpperCase();
  const route = __findRoute(method, path);
  if (!route) return { status: 404, body: { error: 'No route: ' + method + ' ' + path } };
  const ctx = __makeCtx(method, path, route.params, options);
  const normal = __middleware.filter(h => h.length < 4).concat(route.handlers.filter(h => h.length < 4));
  const errors = __middleware.filter(h => h.length >= 4).concat(route.handlers.filter(h => h.length >= 4));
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
          description: 'Create and configure a basic Express application with multiple routes.',
          instructions: `Create an Express app with these routes:
1. \`GET /\` → responds with \`"Hello, Express!"\`
2. \`GET /health\` → responds with JSON \`{ status: 'ok', version: '1.0.0' }\`
3. \`GET /about\` → responds with JSON \`{ app: 'My API', author: 'Your Name' }\`

The app should listen on port 3000 (in our sandbox, app.listen() is a no-op).`,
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
          description: 'Middleware functions run between request and response, allowing you to transform, validate, or reject requests.',
          instructions: `Write these middleware functions and apply them:

1. \`requestLogger\` – logs \`"[METHOD] /path"\` using console.log, then calls next()
2. \`addTimestamp\` – adds \`req.timestamp = new Date().toISOString()\`, then next()
3. \`addRequestId\` – adds \`req.id = Math.random().toString(36).slice(2)\`, then next()

Then create a \`GET /info\` route that uses all three and returns \`{ method, path, timestamp, requestId }\`.`,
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
          description: 'A complete Create, Read, Update, Delete API is the backbone of every web application.',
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
          description: 'Production APIs use Express Router to organize routes and support versioning.',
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
    }
  ]
};

module.exports = { javascriptCourse, expressCourse };
