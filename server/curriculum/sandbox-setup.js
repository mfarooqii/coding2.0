'use strict';
/**
 * MOCK_EXPRESS_SETUP
 * ------------------
 * This string is injected into the VM sandbox BEFORE student code runs.
 * It provides a complete mock of the Express framework, jsonwebtoken, bcryptjs,
 * and the __request / __requestAsync helpers used in test snippets.
 *
 * To add a new mock module, add a branch inside the `require` function below.
 * Keep it deterministic and synchronous (or Promise-based for async mocks).
 */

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

module.exports = MOCK_EXPRESS_SETUP;
