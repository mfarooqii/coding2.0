# 🚀 Node.js & Express.js Mastery — Full Course Plan

> **Vibe:** This isn't a textbook. We're going to build real things, break things on purpose,
> fix them like detectives, and by the end you'll write backend code like you've been doing it for years.
> No fluff. No "hello world" for 10 chapters. Let's go.

---

## Who This Is For

You know some JavaScript. Maybe you've built a small app. Now you want to be the person
on the team who owns the backend — someone who can take a ticket, ship it cleanly, and explain
their decisions to anyone in the room. That's what this course builds.

By the end: you are a senior-level Node.js/Express backend developer. That means you can
architect a system, debug anything, write production-quality code, and — critically — you know
**how to think** about problems, not just how to code them.

---

## How to Use This Course

**Don't skip ahead.** Each part builds muscle memory. Muscle memory doesn't come from reading —
it comes from typing the same pattern 10 times until your fingers know where to go without thinking.

**Rule of thumb:** If you can't explain it out loud to someone who doesn't code, you don't know it yet.
Write in your own words. Teach it. Then move on.

**Debugging is the job.** 50%+ of a developer's time is debugging. Every part of this course
has intentionally broken code. When you encounter it: don't Google immediately. Read the error.
Form a hypothesis. Test the hypothesis. Then Google.

**Use `ticket.md`** to track what you're working on at any given time. Even in a course, treating
each project/feature like a real ticket trains you to think like a professional.

---

## Course Map

```
Part 0: How to Think (meta-skills, mindset, tooling)
Part 1: Node.js Fundamentals (the runtime underneath Express)
Part 2: Express Basics (routing, middleware, req/res)
Part 3: Data & Persistence (SQL, SQLite/Postgres, ORMs)
Part 4: Authentication — the right way (Sessions → JWT → OAuth 2.0)
Part 5: OIDC — Deep Dive (the industry standard SSO protocol)
Part 6: SAML — Enterprise Auth (the one every big company uses)
Part 7: API Design, Validation & Error Handling
Part 8: Testing & Debugging Like a Senior Dev
Part 9: Production Patterns (logging, config, rate limiting, security)
Part 10: Architecture & How to Read/Write a Ticket
──────────────────────────────────────────────────────
Project 1: DevBlog API — full REST API, JWT auth, deployed
Project 2: Team Auth Hub — OIDC provider + SAML SP, multi-tenant
```

---

## Part 0: How to Think 🧠

> Before a single line of code. These are the skills no one teaches but every senior dev has.

### 0.1 — How to Read Code You Didn't Write

Most of your career is reading code, not writing it. Skills:
- Start from the **entry point** (index.js, main.js), not a random file
- Trace the **request lifecycle**: where does it go in, where does it come out?
- Read the **function signature** before the body — the name + params tell you 80%
- `console.log` strategically: print the actual shape of data, not just "it works"
- **Rubber duck debugging**: explain the code to an imaginary person out loud

**Exercise:** Given a real 200-line Express middleware from an OSS project (e.g. `express-session`),
trace what happens to `req` from entry to exit. Draw it on paper.

### 0.2 — How to Read an Error

An error message is a gift. It tells you exactly what went wrong.

```
TypeError: Cannot read properties of undefined (reading 'id')
    at getUserById (/app/services/user.js:23:17)
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
```

Breakdown:
1. **Type** — `TypeError` = you accessed a property on something that was undefined
2. **Message** — `.id` on undefined = `user` is undefined at line 23
3. **Stack** — first line with YOUR code is the real location (not node_modules)
4. **Why?** — probably `getUserById(undefined)` was called, trace back to the caller

**Drill:** Here are 10 error messages. For each: name the type, predict the fix, then verify.

### 0.3 — How to Approach a Ticket

A ticket is just a problem description. Don't write code immediately. Use this process:

1. **Read** the ticket twice. What is the ACTUAL ask? (Not your first impression.)
2. **Clarify** — what's out of scope? What's the edge case? Ask before you build.
3. **Estimate** — break it into sub-tasks. How long does each take? Be honest.
4. **Plan** — write your approach in `ticket.md` before touching code.
5. **Build** — smallest working thing first. Validate. Then expand.
6. **Test** — don't wait until the end. Write tests as you go.
7. **Review** — read your own diff before marking done.

### 0.4 — Tooling Setup

- **Node.js** (v20 LTS) + npm
- **VS Code** with extensions: ESLint, REST Client (`.http` files), GitLens
- **Postman** or **curl** for API testing
- **nvm** — you'll switch Node versions often
- **node --inspect** + Chrome DevTools for debugging (we'll use this a lot)
- **git** — commit small, commit often, write real commit messages

---

## Part 1: Node.js Fundamentals ⚙️

> Express is just a wrapper around Node's `http` module. If you don't understand Node,
> you'll hit walls you can't explain. Let's remove those walls.

### 1.1 — The Event Loop (and why async matters)

Node.js is single-threaded but handles thousands of requests. How? The event loop.

```
┌──────────────────────────────┐
│           call stack          │ ← your synchronous code runs here
└──────────────────────────────┘
         ↓ when empty
┌──────────────────────────────┐
│         event queue           │ ← setTimeout callbacks, I/O callbacks wait here
└──────────────────────────────┘
         ↓ processed by
┌──────────────────────────────┐
│         microtask queue       │ ← Promise .then(), async/await continuations
└──────────────────────────────┘
```

**Key rule:** Microtasks (Promises) always drain BEFORE the next event loop tick.
This is why `Promise.resolve().then(fn)` runs before `setTimeout(fn, 0)`.

**Muscle memory drill:** Write 5 snippets with mixed setTimeout/Promise/async calls.
Predict the output order. Run it. Be right every time before moving on.

### 1.2 — Modules: CommonJS vs ESM

```js
// CommonJS (what Express uses, what you'll see in most backend code)
const fs = require('fs');
module.exports = { myFunction };

// ESM (what modern frontend uses, increasingly backend too)
import fs from 'fs';
export function myFunction() {}
```

Know both. Know when Node uses each (`.cjs`, `.mjs`, `"type": "module"` in package.json).

### 1.3 — Streams & Buffers

File uploads, video, large CSV exports — these are all streams. You can't load a 2GB file into memory.

```js
// Bad (loads entire file into memory)
const data = fs.readFileSync('huge.csv'); 

// Good (processes line-by-line as it arrives)
fs.createReadStream('huge.csv')
  .pipe(csvParser())
  .on('data', (row) => processRow(row));
```

**Exercise:** Build a file upload endpoint that streams a file to disk without loading it into memory.

### 1.4 — The `http` Module (raw, no Express)

Build a tiny HTTP server with ZERO libraries. This destroys the magic of Express and makes
you appreciate what it actually does:

```js
const http = require('http');
const server = http.createServer((req, res) => {
  // req is a ReadableStream. To get the body:
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    const parsed = JSON.parse(body);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ echo: parsed }));
  });
});
server.listen(3000);
```

**Exercise:** Build a raw HTTP server that handles GET/POST, parses JSON bodies, and returns proper status codes.
No Express. No libraries. Pure Node.

### 1.5 — Environment Variables & Config

Hard-coded secrets get you fired (and hacked). Always:

```js
// .env (never commit this)
DATABASE_URL=postgres://localhost/mydb
JWT_SECRET=some-random-long-string

// config.js
require('dotenv').config();
module.exports = {
  db: { url: process.env.DATABASE_URL },
  jwt: { secret: process.env.JWT_SECRET, expiresIn: '7d' },
  port: parseInt(process.env.PORT) || 3000,
};
```

**Pattern:** All config in one file. Never `process.env.X` scattered through your code.

---

## Part 2: Express Basics 🚂

### 2.1 — Your First Real Server

```js
const express = require('express');
const app = express();
app.use(express.json()); // parse JSON bodies
app.use(express.urlencoded({ extended: true })); // parse form data

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.listen(3000, () => console.log('🚀 Ready'));
```

The **request lifecycle** in Express:
```
HTTP Request → express.json() → your middleware → route handler → response
```

### 2.2 — Routing Patterns

```js
// Route parameters — dynamic segments
app.get('/users/:id', (req, res) => {
  const { id } = req.params; // always a string, parseInt if needed
});

// Query parameters — optional filters
app.get('/users', (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
});

// POST body
app.post('/users', (req, res) => {
  const { name, email } = req.body; // requires express.json() above
});
```

**Muscle memory:** The 5 HTTP methods and when to use each:
- `GET` — read (idempotent, no body)
- `POST` — create (sends body, not idempotent)
- `PUT` — replace entirely (idempotent)
- `PATCH` — update partially (not idempotent)
- `DELETE` — remove (idempotent)

### 2.3 — Middleware: The Heart of Express

Middleware is just a function: `(req, res, next) => void`. Stack them like Lego.

```js
// Logger middleware
function logger(req, res, next) {
  console.log(`${req.method} ${req.path}`);
  next(); // MUST call next() or the request hangs forever
}

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.headers.authorization) {
    return res.status(401).json({ error: 'No token' }); // early return stops the chain
  }
  next();
}

app.use(logger);                          // global (all routes)
app.get('/me', requireAuth, handler);     // per-route (only this route)
```

**The most important concept in Express:** Middleware runs in the ORDER you declare it.
`app.use(logger)` BEFORE `app.use(express.json())` means logger can't see the body yet.

### 2.4 — Error Handling

The 4-parameter error handler is special — Express only calls it when `next(err)` is called:

```js
// Regular middleware: 3 params
app.use((req, res, next) => { next(); });

// Error middleware: MUST have exactly 4 params
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal server error',
  });
});
```

**asyncHandler pattern** — never forget to catch async errors:

```js
const asyncHandler = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.get('/users/:id', asyncHandler(async (req, res) => {
  const user = await db.find(req.params.id);
  if (!user) throw createError(404, 'User not found');
  res.json(user);
}));
```

### 2.5 — Express Router — Organising Your Code

As soon as you have more than 3 routes, split by domain:

```
src/
  routes/
    users.js       ← all /users routes
    posts.js       ← all /posts routes
    auth.js        ← /login, /logout, /register
  middleware/
    auth.js        ← authenticate, requireRole
    validate.js    ← requireFields, validateTypes
  app.js           ← wires everything together
```

```js
// routes/users.js
const router = require('express').Router();
router.get('/', listUsers);
router.get('/:id', getUser);
router.post('/', createUser);
module.exports = router;

// app.js
app.use('/api/users', require('./routes/users'));
```

---

## Part 3: Data & Persistence 🗄️

### 3.1 — SQL Fundamentals (the ones you MUST know)

You don't need to be a DBA. You need to know enough to not destroy production data.

```sql
-- The Big 4
SELECT id, name FROM users WHERE active = true ORDER BY name LIMIT 20;
INSERT INTO users (name, email) VALUES ('Alice', 'alice@example.com');
UPDATE users SET active = false WHERE id = 42;
DELETE FROM users WHERE id = 42;

-- JOINs (stop avoiding these)
SELECT p.title, u.name as author
FROM posts p
JOIN users u ON p.user_id = u.id
WHERE p.published = true;

-- Indexes (this is why your query is slow)
CREATE INDEX idx_posts_user_id ON posts(user_id);
```

**Muscle memory drill:** 10 SQL exercises. From "give me all users" to "give me the 5 most
active users in the last 30 days with their post counts."

### 3.2 — Working with SQLite (local) and PostgreSQL (production)

```js
// Using 'better-sqlite3' for SQLite
const db = new Database('./dev.db');
const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);

// Using 'pg' for PostgreSQL
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
```

**Key difference:** SQLite = sync (better-sqlite3). PostgreSQL = async (always await).

### 3.3 — Migrations (never ALTER TABLE manually in production)

```js
// Using 'db-migrate' or 'knex' migrations
// migrations/001_create_users.js
exports.up = (db) => db.createTable('users', {
  id: { type: 'int', primaryKey: true, autoIncrement: true },
  email: { type: 'string', unique: true, notNull: true },
  created_at: { type: 'timestamp', defaultValue: 'now()' },
});
exports.down = (db) => db.dropTable('users');
```

**Rule:** Never edit a migration after it's been run on any shared database.
Add a NEW migration instead.

### 3.4 — Query Builders vs ORMs vs Raw SQL

| Tool | When to use |
|------|-------------|
| Raw SQL | You know exactly what you want, performance matters |
| Query builder (Knex) | SQL but with JS ergonomics, still full control |
| ORM (Prisma, TypeORM) | Rapid development, complex relations, you'll pay later |

For this course: **Knex** for the query builder feel + raw SQL for complex queries.

---

## Part 4: Authentication — The Right Way 🔐

> Auth is where most apps are broken. Learn this right.

### 4.1 — Passwords: How to Not Get Hacked

Never store plain text passwords. Never MD5. Always `bcrypt`:

```js
const bcrypt = require('bcrypt');
const ROUNDS = 12; // higher = slower = more secure (10-12 is good)

// Store (during registration)
const hash = await bcrypt.hash(plainPassword, ROUNDS);
await db.insert('users', { email, password_hash: hash });

// Verify (during login)
const match = await bcrypt.compare(plainPassword, user.password_hash);
if (!match) throw createError(401, 'Invalid credentials');
```

### 4.2 — Sessions (the old way, still used)

```js
const session = require('express-session');
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production' },
}));

// Login
app.post('/login', async (req, res) => {
  const user = await verifyCredentials(req.body);
  req.session.userId = user.id;
  res.json({ message: 'Logged in' });
});

// Protected route
app.get('/me', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
  res.json({ userId: req.session.userId });
});
```

**Problem with sessions:** They're stateful. Every server needs access to the same session store
(Redis, database) in a multi-server setup. JWT solves this.

### 4.3 — JWT (JSON Web Tokens)

```js
const jwt = require('jsonwebtoken');

// Create token on login
const token = jwt.sign(
  { userId: user.id, role: user.role }, // payload
  process.env.JWT_SECRET,               // secret
  { expiresIn: '7d' }                   // options
);

// Verify token in middleware
function authenticate(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
```

**JWT gotchas:**
- They **cannot be revoked** until they expire (use short expiry + refresh tokens)
- The payload is **base64 encoded, not encrypted** — don't put sensitive data in it
- Always verify with the SAME secret used to sign

### 4.4 — OAuth 2.0 (the framework behind "Login with Google")

OAuth 2.0 is a **delegation protocol** — it lets a user grant your app access to their data
on another service without giving you their password.

**The 4 grant types:**
1. **Authorization Code** (web apps) — most secure, use this
2. **PKCE** (mobile/SPA) — Authorization Code without a client secret
3. **Client Credentials** (server-to-server) — no user involved
4. **Device Flow** (TV/CLI) — for devices without a browser

**Authorization Code flow:**
```
User clicks "Login with Google"
     ↓
Your server redirects to Google with:
  - client_id, redirect_uri, scope, state (CSRF token), response_type=code
     ↓
Google shows consent screen, user approves
     ↓
Google redirects to your redirect_uri with:
  - code (one-time use)
  - state (verify this matches what you sent)
     ↓
Your server exchanges code for tokens:
  POST https://oauth2.googleapis.com/token
  { code, client_id, client_secret, redirect_uri, grant_type: 'authorization_code' }
     ↓
Google returns:
  { access_token, refresh_token, id_token, expires_in }
     ↓
Your server uses access_token to call Google APIs
Uses id_token to identify the user
```

---

## Part 5: OIDC — OpenID Connect Deep Dive 🪪

> OIDC is OAuth 2.0 + identity. It's THE standard for "Login with X" and enterprise SSO.
> Every serious web application uses it. Know this cold.

### 5.1 — What OIDC Adds to OAuth 2.0

OAuth 2.0 says: "Here's an access token, go use it."
OAuth 2.0 does NOT tell you WHO the user is.

OIDC adds: **`id_token`** — a JWT that contains the user's identity claims.

```
Standard OIDC claims in id_token:
  sub       — unique user identifier (never changes)
  email     — user's email
  name      — display name
  picture   — profile photo URL
  aud       — intended audience (your client_id)
  iss       — issuer URL (who signed this token)
  exp       — expiration timestamp
  iat       — issued at timestamp
  nonce     — replay attack prevention (you sent this, verify it's the same)
```

### 5.2 — OIDC Discovery Document

Every OIDC provider publishes a discovery document at:
`https://[issuer]/.well-known/openid-configuration`

```json
{
  "issuer": "https://accounts.google.com",
  "authorization_endpoint": "https://accounts.google.com/o/oauth2/v2/auth",
  "token_endpoint": "https://oauth2.googleapis.com/token",
  "userinfo_endpoint": "https://openid.googleapis.com/v1/userinfo",
  "jwks_uri": "https://www.googleapis.com/oauth2/v3/certs",
  "scopes_supported": ["openid", "email", "profile"],
  "id_token_signing_alg_values_supported": ["RS256"]
}
```

**You should never hardcode these URLs** — fetch the discovery document at startup and cache it.

### 5.3 — The Full OIDC Authorization Code + PKCE Flow

```js
const crypto = require('crypto');

// Step 1: Generate PKCE challenge
function generatePKCE() {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

// Step 2: Build authorization URL
function buildAuthUrl(config, state, nonce, codeChallenge) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: 'openid email profile',
    state,      // CSRF protection
    nonce,      // replay attack protection
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return `${config.authorizationEndpoint}?${params}`;
}

// Step 3: Exchange code for tokens
async function exchangeCode(config, code, codeVerifier) {
  const res = await fetch(config.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code_verifier: codeVerifier,
    }),
  });
  return res.json(); // { access_token, id_token, refresh_token, expires_in }
}

// Step 4: Validate the id_token
async function validateIdToken(idToken, config) {
  // Fetch JWKS (public keys from provider)
  const jwks = await fetch(config.jwksUri).then(r => r.json());
  
  // Decode header to find kid (key ID)
  const [headerB64] = idToken.split('.');
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString());
  
  // Find matching public key
  const key = jwks.keys.find(k => k.kid === header.kid);
  
  // Verify signature + claims using a library like 'jose'
  const { jwtVerify, importJWK } = require('jose');
  const publicKey = await importJWK(key);
  const { payload } = await jwtVerify(idToken, publicKey, {
    issuer: config.issuer,
    audience: config.clientId,
  });
  
  // Verify nonce (stored in session before redirect)
  if (payload.nonce !== storedNonce) throw new Error('Invalid nonce');
  
  return payload; // the user's identity claims
}
```

### 5.4 — Token Types: When to Use What

| Token | Where stored | Lifetime | Purpose |
|-------|-------------|---------|---------|
| `id_token` | Never sent to APIs | 1 hour | Identify user during login |
| `access_token` | Authorization header | 1 hour | Call protected APIs |
| `refresh_token` | Secure httpOnly cookie | 30–90 days | Get new access tokens |

**The refresh flow:**
```js
async function refreshAccessToken(config, refreshToken) {
  const res = await fetch(config.tokenEndpoint, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });
  return res.json(); // new { access_token, id_token, expires_in }
}
```

### 5.5 — Building a Mini OIDC Provider (Exercise)

To truly understand OIDC, build one. You'll implement:

1. **Discovery endpoint** `GET /.well-known/openid-configuration`
2. **Authorization endpoint** `GET /authorize` — shows consent, redirects with code
3. **Token endpoint** `POST /token` — exchanges code for tokens, issues id_token
4. **UserInfo endpoint** `GET /userinfo` — returns claims for a valid access_token
5. **JWKS endpoint** `GET /.well-known/jwks.json` — public keys for token verification

This is Project 2's auth foundation.

### 5.6 — Common OIDC Security Pitfalls

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| Not validating `state` | CSRF attacks | Always compare state param to session |
| Not validating `nonce` | Replay attacks | Store nonce in session, verify in id_token |
| Not validating `aud` | Token used by wrong app | Check `aud === client_id` |
| Not validating `iss` | Token from wrong provider | Check `iss === expected issuer` |
| Storing tokens in localStorage | XSS steals tokens | Use httpOnly cookies for refresh tokens |
| Not checking expiry | Using expired tokens | Check `exp` claim or let your JWT lib do it |

---

## Part 6: SAML — Enterprise Auth 🏢

> SAML is 20 years old and runs half of enterprise SSO. Most startups encounter it
> the first time a Fortune 500 customer says "we only support SAML."

### 6.1 — What SAML Is (and Isn't)

SAML (Security Assertion Markup Language) is an XML-based standard for exchanging
authentication and authorization data. Unlike OIDC (which is JSON/JWT), SAML uses
signed XML documents called **Assertions**.

**Key vocabulary:**
- **IdP** (Identity Provider) — the system that authenticates users (Okta, Azure AD, OneLogin)
- **SP** (Service Provider) — your application that trusts the IdP
- **Assertion** — the signed XML document the IdP sends, containing the user's identity
- **Metadata** — XML document each party publishes describing their endpoints + certificates
- **Binding** — how the SAML messages are transmitted (HTTP POST, HTTP Redirect)

### 6.2 — The SAML Flow (SP-Initiated)

```
User visits your app (SP) → isn't logged in
     ↓
SP generates SAMLRequest XML, base64-encodes it, redirects to IdP:
  https://idp.example.com/saml/sso?SAMLRequest=base64(deflate(xml))&RelayState=returnUrl
     ↓
IdP decodes SAMLRequest, authenticates user (their login page)
     ↓
IdP POSTs SAMLResponse to your SP Assertion Consumer Service (ACS) URL:
  POST https://yourapp.com/saml/acs
  Body: SAMLResponse=base64(signed-xml)&RelayState=returnUrl
     ↓
Your SP:
  1. Decodes the SAMLResponse
  2. Validates the XML signature against the IdP's certificate
  3. Checks Issuer, NotBefore, NotOnOrAfter, Recipient, InResponseTo
  4. Extracts NameID (user identifier) and attribute statements
  5. Creates a session, redirects to RelayState
```

### 6.3 — Setting Up a SAML SP with passport-saml

```js
const passport = require('passport');
const { Strategy: SamlStrategy } = require('@node-saml/passport-saml');

passport.use(new SamlStrategy({
  // Your SP settings
  callbackUrl: 'https://yourapp.com/saml/acs',
  issuer: 'https://yourapp.com',  // your SP entity ID
  
  // IdP settings (from their metadata XML)
  entryPoint: 'https://idp.example.com/saml/sso',
  cert: process.env.IDP_CERT,  // IdP's signing certificate (PEM format)
  
  // Your SP private key (for signing AuthnRequests)
  privateKey: process.env.SP_PRIVATE_KEY,
  
  // Attribute mapping
  wantAssertionsSigned: true,
  signatureAlgorithm: 'sha256',
}, async (profile, done) => {
  // profile.nameID = user's identifier
  // profile['email'] = email attribute (mapping depends on IdP config)
  const user = await findOrCreateUser({
    samlId: profile.nameID,
    email: profile.email || profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
  });
  done(null, user);
}));

// Routes
app.get('/saml/login', passport.authenticate('saml'));
app.post('/saml/acs', passport.authenticate('saml', { failureRedirect: '/login' }),
  (req, res) => res.redirect('/dashboard')
);

// Publish SP metadata (IdP needs this to trust you)
app.get('/saml/metadata', (req, res) => {
  res.type('application/xml');
  res.send(strategy.generateServiceProviderMetadata(null, process.env.SP_CERT));
});
```

### 6.4 — SAML Debugging (it will break)

SAML errors are notoriously cryptic. Toolkit:

1. **SAML Tracer** browser extension — decode and inspect SAML messages in real-time
2. **Base64 decode the SAMLResponse** — it's just XML, you can read it
3. **Check the clock** — SAML assertions have `NotBefore`/`NotOnOrAfter`. Clock skew kills them. Keep servers < 60s apart.
4. **Validate the signature** — use `xmlsec1` CLI to verify XML signatures manually
5. **Check the Recipient** — the ACS URL in the assertion MUST match your configured URL exactly (no trailing slash differences)

```bash
# Decode a SAMLResponse from a form POST
echo "base64-here" | base64 -d | python3 -c "import sys,zlib; print(zlib.decompress(sys.stdin.buffer.read(), -15).decode())"

# Or if not deflated
echo "base64-here" | base64 -d
```

### 6.5 — OIDC vs SAML: When to Use Which

| | OIDC | SAML |
|--|------|------|
| Format | JSON / JWT | XML |
| Era | Modern (2014+) | Legacy (2002+) |
| Mobile support | Great | Poor |
| Enterprise IdPs | Yes (Okta, Azure AD) | Yes (Okta, Azure AD, ADFS) |
| Complexity | Medium | High |
| When to use | New integrations, consumer apps | Enterprise customers who demand it |
| Migrate away? | Target state | When customer allows |

---

## Part 7: API Design, Validation & Error Handling 📐

### 7.1 — REST Conventions That Actually Matter

```
Resource naming: plural nouns, not verbs
  ✓ GET /users
  ✓ GET /users/42
  ✓ POST /users
  ✓ DELETE /users/42
  ✗ GET /getUser
  ✗ POST /createNewUser

Nested resources: only 1–2 levels deep
  ✓ GET /users/42/posts
  ✗ GET /users/42/posts/7/comments/3/likes  ← use a dedicated endpoint instead

Status codes: use the right one
  200 OK — successful GET/PUT/PATCH
  201 Created — successful POST (include Location header)
  204 No Content — successful DELETE
  400 Bad Request — invalid input (validation error)
  401 Unauthorized — not authenticated
  403 Forbidden — authenticated but no permission
  404 Not Found — resource doesn't exist
  409 Conflict — duplicate (email already taken)
  422 Unprocessable Entity — valid JSON but fails business logic
  429 Too Many Requests — rate limited
  500 Internal Server Error — your bug
```

### 7.2 — Input Validation with Zod

```js
const { z } = require('zod');

const CreateUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  age: z.number().int().min(13).max(150).optional(),
  role: z.enum(['user', 'admin']).default('user'),
});

// Validation middleware factory
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: result.error.flatten().fieldErrors,
      });
    }
    req.validated = result.data; // use req.validated, not req.body
    next();
  };
}

app.post('/users', validate(CreateUserSchema), async (req, res) => {
  const user = await db.createUser(req.validated);
  res.status(201).json(user);
});
```

### 7.3 — Consistent Error Responses

Every error in your API should have the same shape:

```json
{
  "error": "User not found",
  "code": 404,
  "details": null,
  "requestId": "req_abc123"
}
```

```js
// createError helper
function createError(statusCode, message, details = null) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.details = details;
  return err;
}

// Global error handler (last middleware in your app)
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error(err); // only log 5xx
  res.status(statusCode).json({
    error: err.message || 'Internal server error',
    code: statusCode,
    details: err.details || null,
    requestId: req.id, // added by a requestId middleware
  });
});
```

---

## Part 8: Testing & Debugging Like a Senior Dev 🔍

> The best debuggers aren't the ones who never write bugs.
> They're the ones who find bugs fastest. Here's how.

### 8.1 — The Debugging Mental Model

Every bug is caused by one of three things:
1. **Wrong input** — the data going into a function isn't what you think it is
2. **Wrong logic** — the function is doing the wrong thing with correct data
3. **Wrong expectation** — the function is correct, but you expected different behavior

**Step-by-step debugging process:**
1. Reproduce the bug reliably (if you can't reproduce it, you can't fix it)
2. Read the error message (really read it, don't skim)
3. Form a hypothesis: "I think X is happening because Y"
4. Add a `console.log` (or debugger breakpoint) to test the hypothesis
5. Was your hypothesis right? → fix it. Wrong? → update hypothesis, repeat.
6. Fix the root cause, not the symptom

### 8.2 — Node.js Debugger (node --inspect)

Stop using `console.log` for everything. Use the actual debugger:

```bash
node --inspect --inspect-brk server.js
# Open Chrome → chrome://inspect → Click your Node target
```

Now you get:
- Breakpoints (click line numbers)
- Step over / step into / step out
- Watch expressions
- Call stack
- Scope variables

**Practice:** Set a breakpoint in an Express middleware. Inspect `req`. Watch it transform
as it flows through the chain.

### 8.3 — Unit Tests with Jest/Node Test Runner

```js
// services/user.test.js
const { createUser, getUserById } = require('./user');
const db = require('../db/__mocks__/db'); // mock

jest.mock('../db');

describe('createUser', () => {
  it('should create user with hashed password', async () => {
    const input = { name: 'Alice', email: 'alice@example.com', password: 'secret' };
    const user = await createUser(input);
    expect(user.id).toBeDefined();
    expect(user.password_hash).not.toBe('secret');
    expect(user.password_hash).toMatch(/^\$2b\$/); // bcrypt prefix
  });

  it('should throw 409 if email already exists', async () => {
    db.find.mockResolvedValue({ id: 1 }); // simulate existing user
    await expect(createUser({ email: 'taken@example.com', ... }))
      .rejects.toThrow('Email already taken');
  });
});
```

### 8.4 — Integration Tests (testing the HTTP layer)

```js
const request = require('supertest');
const app = require('../app');

describe('POST /api/users', () => {
  it('creates a user and returns 201', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' });
    
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('alice@example.com');
    expect(res.body.password_hash).toBeUndefined(); // never expose hash!
  });

  it('returns 400 if email is missing', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Bob' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});
```

### 8.5 — How to Debug a Production Issue

**When prod is on fire, follow this process (stay calm):**

1. **What changed?** — Last deploy? Config change? Traffic spike? Dependency update?
2. **Read the logs** — structured logs (JSON) make this way faster than console.log
3. **Isolate the timeframe** — when did errors start? Correlate with deploys/events
4. **Reproduce locally** — if possible, recreate the exact conditions
5. **Binary search** — comment out half the suspect code, is it still broken? Narrow down.
6. **Check the obvious** — env variables, database connections, memory, disk space
7. **Post-mortem** — after fixing: document what happened, why, and how to prevent it

---

## Part 9: Production Patterns 🏭

### 9.1 — Structured Logging with Pino

```js
const pino = require('pino');
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development'
    ? { target: 'pino-pretty' }  // human-readable in dev
    : undefined,                  // JSON in production
});

// Request logger middleware
app.use((req, res, next) => {
  req.log = logger.child({ requestId: crypto.randomUUID() });
  req.log.info({ method: req.method, path: req.path }, 'request');
  next();
});

// Usage in handlers
app.get('/users/:id', async (req, res) => {
  req.log.info({ userId: req.params.id }, 'fetching user');
  const user = await db.find(req.params.id);
  req.log.info({ found: !!user }, 'user fetch complete');
  if (!user) throw createError(404, 'User not found');
  res.json(user);
});
```

**Rule:** Log at INFO what happened, at WARN what's suspicious, at ERROR what broke.
Never log passwords, tokens, or PII.

### 9.2 — Rate Limiting & Security Headers

```js
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

app.use(helmet()); // sets 12+ security headers automatically

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, slow down.' },
}));
```

### 9.3 — Health Checks & Graceful Shutdown

```js
// Health check (for load balancers + Kubernetes)
app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1'); // test DB connection
    res.json({ status: 'ok', uptime: process.uptime() });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'unreachable' });
  }
});

// Graceful shutdown (don't drop in-flight requests)
const server = app.listen(PORT);
process.on('SIGTERM', () => {
  server.close(() => {
    db.end(); // close DB pool
    process.exit(0);
  });
});
```

### 9.4 — The 12-Factor App (principles, not religion)

The most important factors for a Node backend:
1. **Config in environment** — not in code
2. **One codebase** — one repo, multiple deploys
3. **Stateless processes** — don't store state in memory (use Redis/DB)
4. **Backing services as attached resources** — DB, cache are all just URLs in config
5. **Logs as event streams** — don't write log files, write to stdout

---

## Part 10: Architecture & How to Work on a Team 👥

### 10.1 — Layered Architecture (MVC+)

```
Request
  ↓
Router        ← HTTP layer: parse req, call service, format res
  ↓
Middleware    ← cross-cutting: auth, validation, logging
  ↓
Service       ← business logic: "create a user" (no HTTP concepts here)
  ↓
Repository    ← data access: "save a row" (no business logic here)
  ↓
Database
```

Why layers? Because you should be able to change the database without touching
the service layer. You should be able to call a service from a CLI script, not just HTTP.

### 10.2 — How to Read a Ticket (Real Examples)

**Ticket:** "Users can't log in after the password reset flow"

As a junior: immediately open the auth code and start looking.  
As a senior: ask questions first.

```
Questions to ask before touching code:
- When did this start? After a deploy? Always?
- Which users? All of them or specific accounts?
- What's the exact error they see?
- Can you reproduce it in staging?
- What does the login attempt look like in the logs?
```

Then: form a hypothesis, test it, fix the root cause.

**Ticket:** "Add email verification to the signup flow"

As a junior: immediately start coding.  
As a senior: scope it first.

```
Clarifying questions:
- Verified email required before login, or just recommended?
- What happens to existing users?
- What's the verification token expiry?
- Do we resend if the user requests it?
- What email service are we using?
- Is this blocking the current sprint?
```

Write this in `ticket.md` before writing a line of code.

### 10.3 — Code Review: How to Give and Receive Feedback

**Giving a review:**
- Approve small, focused PRs quickly (don't block flow)
- Point to the right abstraction, not just "this is wrong"
- Ask "what's the reason for this approach?" before assuming it's wrong
- Separate blocking issues from suggestions (use `nit:` prefix for nitpicks)

**Receiving a review:**
- Don't take it personally — your code is being reviewed, not you
- Ask for clarification if a comment isn't clear
- If you disagree, argue the code, not your ego
- Say "I learned something here" out loud — it builds trust

### 10.4 — Estimation

**The rule of three:** Take your gut estimate. Multiply by 3. That's your estimate.

Why? You forgot:
- Writing tests
- Code review changes
- That weird edge case you discovered at 4pm
- The 2 hours of debugging the deployment
- The meeting where you explained it

Track your estimates vs actuals. After 20 tickets you'll get good at this.

---

## 🏗️ Project 1: DevBlog API

> "Build a blog platform API. Not a toy — a real one."

### What You'll Build

A full REST API for a blogging platform with:
- User registration and login (JWT)
- Create/read/update/delete posts
- Markdown content support
- Tags and categories
- Comment system
- Pagination and filtering
- Full test suite

### Tech Stack
- Node.js + Express
- PostgreSQL (locally: SQLite)
- Knex (query builder)
- Zod (validation)
- JWT (auth)
- Jest + Supertest (tests)
- Pino (logging)

### API Spec (abbreviated)

```
POST   /api/auth/register    — create account
POST   /api/auth/login       — get JWT
GET    /api/auth/me          — get current user (auth required)

GET    /api/posts            — list posts (filter: ?tag=js&author=alice&page=2)
POST   /api/posts            — create post (auth required)
GET    /api/posts/:slug      — get post by slug
PUT    /api/posts/:id        — update post (author only)
DELETE /api/posts/:id        — delete post (author only)

POST   /api/posts/:id/comments   — add comment (auth required)
GET    /api/posts/:id/comments   — list comments (public)
DELETE /api/comments/:id         — delete comment (comment author or post author)

GET    /api/tags             — list all tags
```

### Milestones

1. **Week 1:** Auth + user model + JWT middleware
2. **Week 2:** Posts CRUD + database schema + migrations
3. **Week 3:** Comments + tags + pagination
4. **Week 4:** Tests (aim for 80%+ coverage), structured logging, deploy

### "Real Senior Dev" Requirements

- [ ] Every endpoint validates input
- [ ] Error responses are consistent (same shape)
- [ ] Passwords are hashed (bcrypt, 12 rounds)
- [ ] Sensitive fields never returned in API responses
- [ ] SQL queries use parameterized statements (no string interpolation)
- [ ] All async route handlers use asyncHandler wrapper
- [ ] Health check endpoint
- [ ] `ticket.md` used for each feature
- [ ] Smoke tests for all custom exercises added

---

## 🏗️ Project 2: Team Auth Hub

> "Build the identity platform your company uses to authenticate all its tools."

### What You'll Build

A multi-tenant identity platform with:
- User management (invite, roles, deactivate)
- **OIDC Provider** — other apps can use your platform as their SSO
- **SAML SP** — connect to an enterprise IdP (Okta, Azure AD via SAML)
- Multi-tenant: each organization has their own settings
- Admin dashboard API for managing users and IdP connections
- Audit log (every login, every permission change)

### Why This Project

This is the system every company needs but few developers fully understand.
After building it:
- You can integrate any SSO system (SAML or OIDC) in a day
- You understand exactly what Okta/Auth0 does under the hood
- You can debug auth issues that stump most developers
- You're the person other teams ask for help with auth

### Tech Stack
- Node.js + Express
- PostgreSQL
- Knex (migrations, query builder)
- `jose` (JWT / JWK operations for OIDC)
- `@node-saml/passport-saml` (SAML SP)
- Redis (session store, PKCE code verifier storage)
- Docker (for local IdP testing with Keycloak)

### Architecture Overview

```
                     ┌─────────────────────────────────────┐
                     │          Team Auth Hub               │
                     │                                      │
  App A  ──OIDC──►  │  /authorize    OIDC Provider         │
  App B  ──OIDC──►  │  /token        issues id_tokens      │
                     │  /userinfo     for apps that         │
                     │  /.well-known  trust it              │
                     │                      │               │
                     │           SP-Initiated SAML          │
                     │                      │               │
                     └──────────────────────┼───────────────┘
                                            │
                                            ▼
                               Enterprise IdP (Okta/Azure AD)
                               authenticates actual users
```

### Milestones

1. **Week 1:** Multi-tenant user management, roles, invite flow
2. **Week 2:** OIDC Provider (full Authorization Code + PKCE)
3. **Week 3:** SAML SP integration (connect to Keycloak in Docker)
4. **Week 4:** Audit log, admin API, integration tests
5. **Week 5:** Security review, smoke tests, documentation

---

## 📋 Exercises Index (to be implemented in curriculum.js)

| ID | Title | Part |
|----|-------|------|
| ex-5-1 | OIDC Authorization Code Flow | Part 5 |
| ex-5-2 | Token Validation & Claim Checking | Part 5 |
| ex-5-3 | Building a Mini OIDC Discovery Endpoint | Part 5 |
| ex-6-1 | SAML SAMLRequest Generation | Part 6 |
| ex-6-2 | SAMLResponse Parsing & Validation | Part 6 |
| ex-7-1 | Zod Schema Validation Middleware | Part 7 |
| ex-7-2 | Consistent Error Handler | Part 7 |
| ex-8-1 | Debugging Broken Middleware (live debug lab) | Part 8 |
| ex-8-2 | Writing Integration Tests with Supertest | Part 8 |
| ex-9-1 | Rate Limiting with Sliding Window | Part 9 |
| ex-9-2 | Structured Logging Middleware | Part 9 |
| ex-10-1 | Layered Architecture: Router → Service → Repository | Part 10 |

---

## 🎓 Graduation Checklist

Before you call yourself a senior Node.js/Express developer, you should be able to:

- [ ] Explain the event loop and why blocking it is bad — without notes
- [ ] Build an Express app from scratch, wire middleware correctly, without looking up the syntax
- [ ] Write `asyncHandler` from memory
- [ ] Describe the full OIDC Authorization Code + PKCE flow, including what to validate
- [ ] Set up a SAML SP integration, exchange metadata with an IdP, debug assertion errors
- [ ] Write a SQL query with JOINs, understand when to add an index
- [ ] Debug a production issue using only logs — no code changes
- [ ] Read a ticket, ask the right clarifying questions, give an estimate within 2x
- [ ] Review someone else's code and give feedback that helps them learn
- [ ] Run the smoke test suite and interpret the results
- [ ] Ship Project 1 and Project 2 — deployed, tested, documented

---

*"You don't rise to the level of your goals, you fall to the level of your systems."
Build the systems. Do the reps. The rest follows.*
## Senior Level Exercises

### Exercise 1: Advanced Routing and Middleware Integration
Implement advanced routing patterns by creating a flexible middleware system that supports authentication, logging, and error handling. Use Express Router to modularize routes.

### Exercise 2: Dynamic Template Engine Implementation
Integrate a dynamic template engine (like EJS or Pug) into your Express application. Render HTML templates dynamically based on API data, ensuring proper escaping of user inputs.

### Exercise 3: RESTful API with Rate Limiting and Error Handling
Develop a robust RESTful API in Express that includes rate limiting to prevent abuse and implements comprehensive error handling for various HTTP status codes.

### Exercise 4: Security Enhancements in Express Applications
Secure your application by implementing CSRF protection, setting up CORS policies, and sanitizing user inputs. Provide examples demonstrating how to defend against common vulnerabilities.

### Exercise 5: Performance Optimization Techniques
Optimize your Express app’s performance by integrating caching strategies, load balancing mechanisms, and profiling tools. Demonstrate improvements in response times under simulated high traffic.
### 7.6 — Senior Challenge: Distributed Systems & Resilience

> After building basic services, you need to understand how they survive failure and scale horizontally. These challenges require thinking about system-wide behaviour.

**Senior Exercise A: Implementing a Circuit Breaker Pattern (Resilience)**
In Express applications that rely on external microservices (e.g., a Payment Service or User Service), failures are inevitable. Implement the Circuit Breaker pattern using an npm package like `opos` or custom logic. The goal is to prevent cascading failures by "failing fast" when downstream services repeatedly time out, allowing them time to recover. Design your Express service wrapper to open, close, and half-open based on failure rates.

**Senior Exercise B: Distributed Rate Limiting with Redis (Scaling)**
A single rate limiter doesn't work in a multi-instance cluster. Implement a globally distributed rate limit for critical endpoints (e.g., login attempts). Use Redis `INCR` commands combined with an expiry window (`EXPIRE`) to enforce limits across all instances of your Express application, ensuring consistent throttling behavior regardless of which server handles the request.

**Senior Exercise C: Event-Driven Architecture Integration (Decoupling)**
Instead of handling long-running tasks synchronously in a single HTTP request handler, design a system where an incoming API call (e.g., "Create Order") publishes a message to a message broker (Kafka/RabbitMQ). Implement the Express endpoint only for validation and publishing, then create separate worker processes that consume this event and perform heavy processing (inventory deduction, payment processing, email generation) asynchronously.

**Senior Exercise D: Zero Downtime Deployment Strategy (Operations)**
Simulate an environment where your service must be updated without interruption. Modify your Express server to listen for specific OS signals (`SIGTERM`, `SIGINT`) to initiate a "graceful shutdown." Implement multiple health check endpoints (`/live` and `/ready`). Configure the server so that it only stops accepting new connections after all in-flight requests have completed processing, allowing load balancers to drain traffic correctly.

**Senior Exercise E: End-to-End Distributed Tracing (Observability)**
In a microservice environment, tracking a single request's journey is impossible with simple logs. Implement a distributed tracing solution using OpenTelemetry or similar. Modify your Express middleware to generate and propagate a unique `traceId` through HTTP headers across multiple internal service calls. Log the span start/end times at each hop to visualize latency bottlenecks in production-grade monitoring tools like Jaeger.
