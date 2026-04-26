'use strict';
/**
 * Express Chapter 5 — Authentication & Security
 * ----------------------------------------------------------------
 * Extracted from curriculum.js to follow the ch11-ch16 file pattern.
 */

const MOCK_EXPRESS_SETUP = require('../sandbox-setup');

module.exports =     {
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
    };
