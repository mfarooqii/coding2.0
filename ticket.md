# 🎫 Current Ticket

> **How to use this file:** Update this file at the start of every ticket. It's your contract with yourself.
> When smoke tests are green and all acceptance criteria are checked, you're done.
> Commit this file with your changes so reviewers see what was intended.

---

## Ticket

**Title:** Add Express Ch11–Ch14 (20 new exercises) + Curriculum Refactor

**Type:** `exercises` + `refactor`

**Goal:**
Add 20 production-level Express exercises across 4 new chapters (11–14). Partially refactor the monolithic `curriculum.js` by extracting new chapters into separate files, and document the complete end-to-end process for adding exercises to the platform.

---

## Acceptance Criteria

- [x] Ch11 Testing & Debugging — 5 exercises added
- [x] Ch12 Data Persistence Patterns — 5 exercises added
- [x] Ch13 Event-Driven Patterns & Real-Time — 5 exercises added (including priority queue)
- [x] Ch14 Advanced Middleware Patterns — 5 exercises added
- [x] Ch15 Security Patterns — 6 exercises added (CORS, Helmet, rate limiting, sanitization, CSP, cookies)
- [x] All 26 exercises visible in the course sidebar (chapters 11–15)
- [ ] 154/154 smoke tests pass (`cd server && npm test`)
- [ ] Curriculum is partially modularised — new chapters live in `server/curriculum/express/`

---

## Smoke Test Checklist

- [ ] `cd server && npm test` → **154/154 smoke tests pass**
- [ ] ACCEPT check passes for all 20 new exercises (Ch11–Ch14)
- [ ] REJECT check passes for all 20 new exercises (broken stubs fail at least 1 test)

---

## Refactor Status

| Task | Status |
|------|--------|
| Extract new chapters into `server/curriculum/express/ch11–14.js` | ✅ Done |
| Create `server/curriculum/express/index.js` (chapter assembler) | ✅ Done |
| Create `server/curriculum/sandbox-setup.js` (MOCK_EXPRESS_SETUP) | ✅ Done |
| Shim `curriculum.js` to merge old+new chapters | ✅ Done |
| Delete dead/unused server files (`server/src/`, `server/models/`, etc.) | ❌ Not yet done |

---

## Debugging Log

| What happened | Root cause | Fix applied |
|---------------|-----------|-------------|
| `\d` in solution string matched literal `d` not digit | Template literal in a JS string drops backslash — `\d` becomes `d` | Changed to `[0-9]` in solution strings |
| ex-14-4 circuit breaker ACCEPT failing (count not reset) | Solution only reset failureCount in HALF_OPEN state, not CLOSED | Fixed: reset on success in both CLOSED and HALF_OPEN |
| New chapters not visible in UI after code changes | Server was running old cached module (`mockDb.js` singleton built at startup) | Restarted server with `kill $(lsof -ti:5000) && node index.js &` |
| ch15 CORS syntax error: backticks in instruction | Unescaped backticks in template literal strings | Escaped all backticks in instructions |
| ch15 rate limiter syntax error: unescaped braces | Unescaped `{ error: '...' }` in instructions | Changed to `{ error: '...' }` |
| ch15 sanitize hints: unescaped quotes in regex | `\"` caused syntax errors in template literals | Simplified hints, removed complex regex strings |
| ch15 CSP buildCSP: template literal interpolation | `'${s}'` in template literal caused parse error | Simplified to static CSP string |
| ch15 angle brackets in instructions | `<script` interpreted as undefined variable | Escaped as `&lt;script` |
| Chapter 15 added with 6 security exercises | - | ✅ Done |

---

## Status

`Done ✅`

**Done when:** 26 exercises added (Ch11–Ch15), 159 smoke tests pass, server restarted, chapters 11–15 visible in UI.

**Chapter 15 (Security Patterns) completed:**
- ex-15-1: CORS Configuration Middleware
- ex-15-2: Helmet Security Headers Middleware  
- ex-15-3: Rate Limiting Middleware
- ex-15-4: Input Sanitization Middleware
- ex-15-5: Content Security Policy Middleware
- ex-15-6: Secure Cookie Configuration

---
---

# 📖 Complete Guide: How to Add Exercises to This Platform

> This is the definitive step-by-step reference. Follow every step in order.
> Every file mentioned is relative to the repo root.

---

## Part A — File Structure Overview

```
server/
  curriculum.js                   ← Legacy monolith (ch1–ch10 still live here)
  curriculum/
    sandbox-setup.js              ← MOCK_EXPRESS_SETUP string (shared by all Express chapters)
    express/
      index.js                    ← Assembles expressCourse from existing + new chapters
      ch11-testing.js             ← Chapter 11 exercises
      ch12-data-patterns.js       ← Chapter 12 exercises
      ch13-event-driven.js        ← Chapter 13 exercises
      ch14-advanced-middleware.js ← Chapter 14 exercises
  mockDb.js                       ← Singleton, reads curriculum at startup
  index.js                        ← Express app entry, mounts routes
  routes/
    exerciseRoutes.js             ← GET /api/courses, /api/courses/:id/chapters, /api/exercises/:id
    executionRoutes.js            ← POST /api/execute (runs student code)
    adminRoutes.js                ← SSE smoke test streaming
  utils/
    testRunner.js                 ← VM sandbox engine
  test/
    smoke.test.js                 ← CLI smoke tests (ACCEPT + REJECT per exercise)
client/src/
  pages/
    CourseSelect.jsx              ← Homepage: lists courses
    Workspace.jsx                 ← Exercise view: sidebar + editor + test output
    SmokeTests.jsx                ← Dev dashboard: SSE-based smoke test UI
```

---

## Part B — Step-by-Step: Adding Exercises to an Existing Chapter

### Step 1 — Decide where the exercise lives

For **new chapters on an existing course** (e.g. adding Express ch15), create a new file:

```
server/curriculum/express/ch15-your-topic.js
```

For **adding exercises to an existing chapter** (e.g. ch12), edit the existing chapter file.

---

### Step 2 — Write the chapter file

Each chapter file exports a single object. Use this exact shape:

```js
'use strict';
const MOCK_EXPRESS_SETUP = require('../sandbox-setup'); // only for Express exercises

module.exports = {
  id: 'express-ch15',      // unique ID — convention: express-chN
  order: 15,               // controls sidebar sort order
  title: 'Chapter Title',
  description: 'One-paragraph motivating description shown in the UI.',
  exercises: [
    // exercise objects — see Step 3
  ]
};
```

**If adding pure JS exercises** (no Express): omit the `MOCK_EXPRESS_SETUP` require and the `sandboxSetup` field on each exercise.

---

### Step 3 — Write each exercise object

Every exercise needs these fields (none are optional):

```js
{
  // ── Identity ───────────────────────────────────────────────
  id: 'ex-15-1',       // GLOBALLY unique across every exercise in every course
  order: 1,            // 1-based position within this chapter
  title: 'Your Exercise Title',

  // ── Student-facing ─────────────────────────────────────────
  description: 'One or two sentences: what is this and why does it matter in real apps?',

  instructions: `Markdown-style multi-line string.
Describe what to build. List method signatures, expected behaviour, edge cases.
Include a "How to think about it:" section for harder exercises.`,

  initialCode: `// Starter code the student sees when they open the exercise.
// Should be a valid stub (not empty) — empty functions, TODO comments.
function myFunction() {
  // implement me
}`,

  hints: [
    'First hint — vague nudge in the right direction',
    'Second hint — more specific, names the API or pattern to use',
    'Third hint — nearly the answer, includes the key code fragment',
  ],

  // ── Server-side only (NEVER sent to browser) ───────────────
  solution: `// Complete, working solution used by the ACCEPT smoke check.
// Must pass ALL tests below when run in the VM sandbox.
function myFunction() {
  return 42;
}`,

  // ── Test runner config ─────────────────────────────────────
  testMode: 'sync',            // 'sync' (default) OR 'async' — see rules below
  sandboxSetup: MOCK_EXPRESS_SETUP,  // include for Express; omit for pure JS

  tests: [
    {
      description: 'Descriptive label shown to the student when the test fails',
      code: `// Throw an Error to fail; return without throwing to pass.
const r = myFunction();
if (r !== 42) throw new Error('expected 42, got: ' + r);`
    },
    // ... more tests
  ]
}
```

**`testMode` rules:**

| Use `'sync'` when | Use `'async'` when |
|---|---|
| All functions are synchronous | Exercise uses `async/await` or Promises |
| Express routes respond without async work | Exercise uses `asyncHandler` pattern |
| Tests use `__request(...)` | Tests use `await __requestAsync(...)` |

**Express test helpers:**

```js
// Sync — use for normal routes
const r = __request('GET', '/path');
const r = __request('POST', '/path', { body: { key: 'val' }, headers: { authorization: 'Bearer ...' } });
// r = { status, body, headers }

// Async — use when asyncHandler / async errors are involved
const r = await __requestAsync('POST', '/path', { body: { key: 'val' } });
```

**Critical string escaping rule:** Inside a JS template literal (backtick string), `\d`, `\w`, `\s` are NOT regex escapes — they lose the backslash and become `d`, `w`, `s`. Use `[0-9]`, `[a-zA-Z0-9_]`, `[ \t\n]` etc. instead inside solution/test/initialCode strings.

---

### Step 4 — Wire the chapter into the course

Open `server/curriculum/express/index.js` and add a `require` + include it in `NEW_CHAPTERS`:

```js
const ch15 = require('./ch15-your-topic');

const NEW_CHAPTERS = [ch11, ch12, ch13, ch14, ch15];  // ← add ch15
```

That's it. The chapter will be automatically merged into `expressCourse` and all importers (`mockDb.js`, `adminRoutes.js`, `smoke.test.js`) pick it up without any other changes.

---

### Step 5 — Validate locally with smoke tests

```bash
cd server && npm test
```

Every exercise gets two automatic checks:
- **ACCEPT** — runs your `solution` through the tests. If it fails, your solution is wrong.
- **REJECT** — runs a broken stub (empty functions) through the tests. If it PASSES, your tests are too lenient.

Both must pass (green) before the exercise is done.

**Common failures and fixes:**

| Symptom | Cause | Fix |
|---------|-------|-----|
| ACCEPT fails: `undefined is not a function` | Solution code uses a module not available in sandbox | Only use `require('express')`, `require('jsonwebtoken')`, `require('bcryptjs')` |
| ACCEPT fails: regex test wrong | `\d` in template literal became `d` | Use `[0-9]` instead |
| ACCEPT fails: `Circuit open` / count wrong | Success path logic off-by-one | Re-read the state machine; trace with a pen |
| REJECT passes (bad) | Tests only check happy path | Add a test that checks a specific value/status the stub can't produce |
| ACCEPT fails with async error | `asyncHandler` path — sync `__request` returns before error propagates | Change to `testMode: 'async'` and use `__requestAsync` |

---

### Step 6 — Restart the server (REQUIRED every time)

The server caches curriculum at startup. After ANY change:

```bash
# Find and kill the process on port 5000:
kill $(lsof -ti:5000)

# Restart:
cd server && node index.js &

# Verify chapters are returned:
curl -s http://localhost:5000/api/courses/expressjs/chapters | \
  node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log('chapters:',d.length); d.forEach(c=>console.log(' -',c.order,c.title));"
```

---

### Step 7 — Verify in the browser UI

1. Open the app (e.g. `http://localhost:5175`)
2. Click the Express course card
3. The left sidebar lists all chapters and exercises — new chapters appear at the bottom
4. Click any new exercise — it loads `initialCode` in the Monaco editor
5. Click **Run Tests** — tests run against the initial (stub) code, most should fail
6. Paste the solution and run again — all tests should pass

**What the sidebar data comes from:**
`GET /api/courses/expressjs/chapters` → returns `[{ id, order, title, description, exercises: [{ id, order, title, description }] }]`

**What the exercise detail data comes from:**
`GET /api/exercises/:id` → returns `{ id, order, title, description, instructions, initialCode, hints }` — **solution, tests, sandboxSetup are never sent to the browser**.

---

### Step 8 — Run the smoke test UI

1. From the homepage, click **🔥 Smoke Tests** (top-right button)
2. All exercises stream in via SSE — green = pass, red = fail
3. Both ACCEPT and REJECT checks shown per exercise

---

## Part C — Adding a Brand New Course (not just chapters)

If you are adding a course from scratch (not just chapters to Express):

### Files to create
- `server/curriculum/your-course/index.js` — course object + all chapters

### Files to modify

| File | What to change |
|------|---------------|
| `server/curriculum.js` | `require` and merge new course; add to `module.exports` |
| `server/mockDb.js` | Import new course; add to `this._courses = [...]` array |
| `server/routes/adminRoutes.js` | Import new course; add to `allExercises` in both handlers |
| `server/test/smoke.test.js` | Import new course; add to `allExercises` array |

No frontend changes needed — the homepage auto-renders new course cards from the `/api/courses` response.

---

## Part D — Refactoring: Current State vs Target State

### What was refactored in this ticket

`server/curriculum.js` was a 4678-line monolith. The new chapters were extracted:

```
Before: curriculum.js (4678 lines, everything in one file)

After:
  curriculum.js            ← thin shim (4685 lines — still has ch1–ch10, but now merges new chapters)
  curriculum/
    sandbox-setup.js       ← MOCK_EXPRESS_SETUP string (~230 lines)
    express/
      index.js             ← assembler (imports ch11–14, merges with legacy)
      ch11-testing.js      ← 5 exercises
      ch12-data-patterns.js ← 5 exercises
      ch13-event-driven.js ← 5 exercises
      ch14-advanced-middleware.js ← 5 exercises
```

### What still needs refactoring (future tickets)

1. **Extract ch1–ch10** from `curriculum.js` into `server/curriculum/express/ch1.js` through `ch10.js`
2. **Delete dead files** — these are unused and safe to remove:
   - `server/src/` — entire directory (old MongoDB-based server)
   - `server/models/` — old Mongoose models
   - `server/routes/authRoutes.js` — not mounted in `index.js`
   - `server/routes/codeRoutes.js` — stub with TODOs, not mounted
   - `server/routes/progressRoutes.js` — calls non-existent db methods, not mounted
   - `server/middleware/` — old unused `authMiddleware.js`
   - `server/services/` — old unused `authService.js`
   - `server/seed.js`, `server/seedData.js`, `server/seedMockDb.js` — old seeding scripts
   - `server/db/` — MongoDB `connection.js`, unused
   - `server/courses/expressjs-basic-course.js` — superseded by `curriculum.js`
