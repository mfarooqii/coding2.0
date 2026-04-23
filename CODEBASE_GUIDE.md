# 🗺️ Codebase Guide for AI Agents

> **Read [`AGENT_START_HERE.md`](./AGENT_START_HERE.md) first** — it tells you the reading order
> and update protocol. This file is Step 4 in that sequence (the technical deep-dive).
>
> **When you find new pitfalls or patterns while working:** Update this file immediately.
> Add pitfalls to §9, update §5 if you discover a new test pattern, update §3 if the
> course-adding steps change. A stale guide is worse than no guide.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [How the Request Lifecycle Works](#2-how-the-request-lifecycle-works)
3. [How to Add a New Course](#3-how-to-add-a-new-course)
4. [How to Add Exercises to a Course](#4-how-to-add-exercises-to-a-course)
5. [Writing Tests and Smoke Test Validation](#5-writing-tests-and-smoke-test-validation)
6. [The VM Sandbox — Capabilities and Limits](#6-the-vm-sandbox--capabilities-and-limits)
7. [How the Frontend Displays Courses and Exercises](#7-how-the-frontend-displays-courses-and-exercises)
8. [Smoke Test System — CLI and UI](#8-smoke-test-system--cli-and-ui)
9. [Common Pitfalls and Gotchas](#9-common-pitfalls-and-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Architecture Overview

```
+-----------------------------------------------------+
|                   Browser (React)                   |
|  client/src/pages/CourseSelect.jsx  -- homepage     |
|  client/src/pages/Workspace.jsx     -- exercise view|
|  client/src/pages/SmokeTests.jsx    -- dev dashboard|
+--------------------+--------------------------------+
                     | HTTP / SSE  (port 5000)
+--------------------v--------------------------------+
|              Express API (server/)                  |
|  index.js                -- app entrypoint          |
|  routes/exerciseRoutes.js -- /api/courses, etc.     |
|  routes/executionRoutes.js-- /api/execute           |
|  routes/adminRoutes.js   -- /api/admin/smoke-tests  |
+--------------------+--------------------------------+
                     | require()
+--------------------v--------------------------------+
|              mockDb.js  (singleton)                 |
|  Reads curriculum.js at startup.                    |
|  Builds in-memory course/exercise map.              |
+--------------------+--------------------------------+
                     | require()
+--------------------v--------------------------------+
|          server/curriculum.js  <- SINGLE SOURCE     |
|  ALL courses, chapters, exercises, solutions,       |
|  tests, and MOCK_EXPRESS_SETUP live here.           |
+-----------------------------------------------------+
```

### Key Files at a Glance

| File | Role |
|------|------|
| `server/curriculum.js` | **Single source of truth** — every course, chapter, exercise |
| `server/mockDb.js` | Singleton that reads curriculum at startup; serves data to routes |
| `server/index.js` | Express app setup, CORS, route mounting |
| `server/routes/exerciseRoutes.js` | `GET /api/courses`, `GET /api/courses/:id/chapters`, `GET /api/exercises/:id` |
| `server/routes/executionRoutes.js` | `POST /api/execute` — runs student code in VM sandbox |
| `server/routes/adminRoutes.js` | `GET /api/admin/smoke-tests/stream` (SSE), `POST /api/admin/smoke-tests` (bulk) |
| `server/utils/testRunner.js` | VM sandbox engine — runs student code + tests |
| `server/test/smoke.test.js` | CLI smoke test suite (ACCEPT + REJECT per exercise) |
| `client/src/App.jsx` | Root; manages `screen` state: `'courses'`, `'workspace'`, `'smoke-tests'` |
| `client/src/pages/CourseSelect.jsx` | Homepage — fetches `/api/courses` and `/api/courses/:id/chapters` |
| `client/src/pages/Workspace.jsx` | Exercise sidebar + editor + runner |
| `client/src/pages/SmokeTests.jsx` | Dev dashboard — SSE-based smoke test UI |
| `client/src/store/progressStore.jsx` | localStorage-based progress tracking |

---

## 2. How the Request Lifecycle Works

### Student submits code

1. Browser sends `POST /api/execute` with `{ exerciseId, code }`
2. `executionRoutes.js` looks up the exercise via `mockDb.getExercise(exerciseId)`
3. Calls `runTests(exercise, userCode)` in `testRunner.js`
4. `testRunner.js` creates a VM context, runs `exercise.sandboxSetup` (if any), runs user code, then runs each test
5. Returns `{ passed: bool, testResults: [...], output: [...] }`

### Browser loads courses

1. `CourseSelect.jsx` mounts → `fetch('/api/courses')` → `mockDb.getCourses()`
2. Also fetches `/api/courses/:id/chapters` per course (for progress stats)
3. `mockDb` singleton is built **at server startup** from `curriculum.js`

> **CRITICAL:** After ANY change to `curriculum.js`, you MUST restart the server.
> The singleton is built once at startup and Node.js caches modules.
> Changes to curriculum.js will NOT appear until the server process is restarted.

---

## 3. How to Add a New Course

### Step 1: Define the course object in `server/curriculum.js`

Add a new const before the `module.exports` line. Follow this exact schema:

```js
const myNewCourse = {
  id: 'my-course-id',         // URL-safe, lowercase, no spaces — used in ALL API routes
  title: 'My Course Title',
  description: 'One-sentence pitch of what students will learn.',
  icon: '🎯',                 // Emoji shown on the course card
  color: 'from-blue-500 to-indigo-600',  // Tailwind gradient for card + progress bar
  chapters: [
    // chapters go here (see Section 4)
  ]
};
```

### Step 2: Export the new course from `curriculum.js`

Find the **very last line** of `curriculum.js`:

```js
module.exports = { javascriptCourse, expressCourse };
```

Add your course:

```js
module.exports = { javascriptCourse, expressCourse, myNewCourse };
```

**This must always be the last line of the file. Never add code after module.exports.**

### Step 3: Register in `server/mockDb.js`

```js
// Change the import at the top:
const { javascriptCourse, expressCourse, myNewCourse } = require('./curriculum');

// Add to the _courses array in the constructor:
this._courses = [javascriptCourse, expressCourse, myNewCourse];
```

### Step 4: Register in `server/routes/adminRoutes.js`

```js
// Update import:
const { javascriptCourse, expressCourse, myNewCourse } = require('../curriculum');

// Update allExercises in BOTH route handlers (SSE and POST):
const allExercises = [
  ...collectExercises(javascriptCourse),
  ...collectExercises(expressCourse),
  ...collectExercises(myNewCourse),
];
```

### Step 5: Register in `server/test/smoke.test.js`

```js
// Update import:
const { javascriptCourse, expressCourse, myNewCourse } = require('../curriculum');

// Update allExercises array:
const allExercises = [
  ...collectExercises(javascriptCourse),
  ...collectExercises(expressCourse),
  ...collectExercises(myNewCourse),
];
```

### Step 6: Restart the server (REQUIRED)

Find the PID of the running server on port 5000, stop that process, then restart:

```bash
# Find the PID:
lsof -ti:5000

# Stop it using the PID from above, then restart:
cd server && node index.js &
```

### Step 7: Verify in browser and API

```bash
curl -s http://localhost:5000/api/courses
# Your course should appear with correct chapterCount and totalExercises
```

Then open the browser — the new course card appears on the homepage automatically. No frontend code changes needed.

---

## 4. How to Add Exercises to a Course

### Chapter schema

```js
{
  id: 'course-ch1',         // Unique within the course — convention: <courseId>-ch<n>
  title: 'Chapter Title',
  description: 'What this chapter covers and why it matters to students.',
  order: 1,                 // Integer — controls display order in sidebar (1, 2, 3...)
  exercises: [
    // exercise objects here
  ]
}
```

### Exercise schema (complete)

```js
{
  // Identity
  id: 'ex-1-1',             // Globally unique across ALL courses
  order: 1,                 // Display order within chapter (1, 2, 3...)
  title: 'Exercise Title',

  // Shown to student
  description: 'Motivating 1-2 sentence description. Why does this matter?',
  instructions: `Multi-line string explaining what to build.
Use markdown-ish formatting. Include what to implement and
optionally a "How to think about it:" section.`,
  initialCode: `// Starter code the student sees when opening the exercise
function myFunction() {
  // implement me
}`,
  hints: [
    'First hint — vague nudge',
    'Second hint — more specific',
    'Third hint — nearly the answer'
  ],

  // Used server-side only (NEVER sent to the browser)
  solution: `// Complete, working solution used for ACCEPT smoke check
function myFunction() {
  return 42;
}`,
  testMode: 'sync',           // 'sync' or 'async' — see Section 5
  sandboxSetup: undefined,    // Set to MOCK_EXPRESS_SETUP for Express exercises; omit for pure JS

  tests: [
    {
      description: 'Shown to student on failure',
      code: `const result = myFunction();
if (result !== 42) throw new Error('expected 42, got: ' + result);`
    }
  ]
}
```

### Pure JS exercise (no Express)

```js
{
  id: 'js-1-1',
  order: 1,
  title: 'Add Two Numbers',
  description: '...',
  instructions: '...',
  initialCode: `function add(a, b) {\n  // implement\n}`,
  hints: ['Use the + operator'],
  solution: `function add(a, b) { return a + b; }`,
  testMode: 'sync',
  // sandboxSetup omitted
  tests: [
    { description: 'add(2, 3) returns 5', code: `if(add(2,3)!==5) throw new Error('got '+add(2,3));` }
  ]
}
```

### Express exercise (sync — no async errors)

```js
{
  id: 'ex-1-1',
  solution: `const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Hello'));
app.listen(3000);`,
  testMode: 'sync',
  sandboxSetup: MOCK_EXPRESS_SETUP,  // The constant defined at top of curriculum.js
  tests: [
    { description: 'GET / returns Hello', code: `const r=__request('GET','/'); if(r.body!=='Hello') throw new Error(r.body);` }
  ]
}
```

### Express exercise (async — uses asyncHandler or async error paths)

```js
{
  id: 'ex-8-1',
  solution: `/* ... uses asyncHandler ... */`,
  testMode: 'async',               // REQUIRED when asyncHandler is involved
  sandboxSetup: MOCK_EXPRESS_SETUP,
  tests: [
    // Use await __requestAsync instead of __request
    { description: 'GET /boom returns 500', code: `const r=await __requestAsync('GET','/boom'); if(r.status!==500) throw new Error('status: '+r.status);` }
  ]
}
```

---

## 5. Writing Tests and Smoke Test Validation

### Test code contract

A test code string:
- **Throws an Error** → test **FAILS** (shown to student with the error message)
- **Returns without throwing** → test **PASSES**

```js
// Pattern: check return value
{ code: `const r = add(2,3); if(r!==5) throw new Error('expected 5, got: '+r);` }

// Pattern: check HTTP response shape
{ code: `const r=__request('POST','/users',{body:{name:'Alice'}}); if(r.status!==201) throw new Error('status: '+r.status);` }

// Pattern: check error response
{ code: `const r=__request('GET','/missing'); if(r.status!==404) throw new Error('status: '+r.status);` }
```

### testMode: 'sync' vs 'async'

**Use `testMode: 'sync'` when:**
- Student functions are synchronous
- Express routes respond without async operations
- All test code uses `__request(...)` (no `await`)

**Use `testMode: 'async'` when:**
- Exercise uses `async/await` or returns Promises
- Exercise uses `asyncHandler` pattern
- Test code needs `await __requestAsync(...)`
- You are testing error paths that go through `next(err)`

**Why this matters:** `asyncHandler` wraps handlers with `Promise.resolve().catch(next)`. When a handler throws asynchronously, the error reaches `next` via the Promise chain. The synchronous `__request()` returns BEFORE that chain resolves — so the error handler never fires and tests see status 200 instead of 500.

### __request (sync) options

```js
__request('GET', '/path')
__request('POST', '/path', { body: { key: 'value' } })
__request('DELETE', '/path/1', { headers: { authorization: 'Bearer token' } })
// Returns: { status: number, body: any, headers: object }
```

### __requestAsync (async) options

```js
await __requestAsync('GET', '/path')
await __requestAsync('POST', '/path', { body: { key: 'value' } })
await __requestAsync('PUT', '/path/1', { body: { name: 'Updated' } })
// Returns: { status: number, body: any, headers: object }
```

### Writing strong tests — checklist

- [ ] At least 1 test covers the happy path (valid input → correct output/status)
- [ ] At least 1 test covers an error/edge case (invalid input → expected error)
- [ ] Error messages are informative: include actual value vs expected value
- [ ] HTTP status codes are explicitly checked (`r.status !== 201`)
- [ ] Body fields are checked with specific values (`r.body.name !== 'Alice'`)
- [ ] The broken stub (empty functions / empty Express app) will fail at least 1 test

### Running smoke tests

```bash
cd server
npm test
# Pass: "All smoke tests passed — every exercise is bulletproof!"
# Fail: "FAILURES:" with exercise ID and failing test details
```

### What ACCEPT and REJECT mean

| Check | Code tested | Fails when |
|-------|-------------|------------|
| **ACCEPT** | `exercise.solution` | Solution doesn't pass its own tests |
| **REJECT** | Broken stub (empty functions / empty Express app) | Stub accidentally passes all tests (tests too lenient) |

---

## 6. The VM Sandbox — Capabilities and Limits

`server/utils/testRunner.js` creates an isolated Node.js VM context. Student code runs here.

### Available globals

```
JSON, Math, Array, Object, String, Number, Boolean, RegExp, Date, Error
Symbol, Map, Set, WeakMap, WeakSet, Promise, Proxy, Reflect
parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent
Buffer
btoa(s)            -- base64 encode
atob(s)            -- base64 decode
console.log/error/warn/info  -- captured to output[], NOT real stdout
setTimeout(fn)     -- calls fn() IMMEDIATELY and SYNCHRONOUSLY (no delay!)
setInterval()      -- no-op
clearTimeout()     -- no-op
clearInterval()    -- no-op
process.env        -- empty object {}
process.uptime()   -- always returns 0
```

### NOT available in sandbox

```
require()          -- blocked unless MOCK_EXPRESS_SETUP provides a restricted version
fs, path, http, https, crypto, child_process  -- NO real Node modules
real network requests
real timers (setTimeout fires immediately and synchronously)
crypto.subtle or crypto.createHash
real process.env values
```

### The setTimeout trap

In the sandbox, `setTimeout(() => fn(), 0)` calls `fn()` **immediately and synchronously**, BEFORE Promise microtasks fire. This is the **opposite** of real Node.js.

```
Real Node.js: sync → Promise.then() microtasks → setTimeout callbacks
Sandbox:      sync → setTimeout callback (immediate) → Promise.then() microtasks
```

**Never write tests that depend on microtask-before-macrotask ordering.**

### Extra globals from MOCK_EXPRESS_SETUP (Express exercises only)

When `sandboxSetup: MOCK_EXPRESS_SETUP` is set:

```
require('express')      -- mock Express factory
require('jsonwebtoken') -- deterministic JWT mock (btoa/atob-based)
require('bcryptjs')     -- async bcrypt mock (deterministic hash)
require('bcrypt')       -- same as bcryptjs mock

__request(method, path, options)       -- synchronous HTTP simulation
__requestAsync(method, path, options)  -- async HTTP simulation
```

### Mock Express capabilities

```
app.use(fn)                  -- global middleware
app.use('/prefix', router)   -- mount router with path prefix
router.use('/sub', router2)  -- nested routers (/api/v1/users style)
app.get/post/put/patch/delete('/path', handler)
express.json()               -- parses req.body from options.body
express.Router()             -- creates sub-router
res.send(body)
res.json(body)
res.status(n)                -- chainable: res.status(201).json({...})
res.set(key, value)          -- captured to headers (returned in result)
res.set({ key: value })
res.header()                 -- alias for res.set()
req.params, req.query, req.body, req.headers, req.method, req.path
Error middleware (4-param)   -- fires on next(err) or async error
```

---

## 7. How the Frontend Displays Courses and Exercises

### Screen navigation

```
App.jsx manages screen state:
  'courses'     --> CourseSelect.jsx   (homepage, default)
  'workspace'   --> Workspace.jsx      (exercise view)
  'smoke-tests' --> SmokeTests.jsx     (dev tool)

Flow:
  User clicks course card --> onSelect(courseId) --> screen = 'workspace'
  User clicks back button --> onBack()           --> screen = 'courses'
  User clicks "Smoke Tests" button              --> screen = 'smoke-tests'
```

### CourseSelect.jsx — homepage

On mount:
1. `GET /api/courses` → array of course summaries (id, title, description, icon, color, totalExercises, chapterCount)
2. `GET /api/courses/:id/chapters` per course → for progress computation via progressStore

Renders one card per course. Card shows:
- Icon, title, description, chapter count, exercise count (from API)
- Progress bar (from localStorage via progressStore)

**When you add a course:** it auto-appears on the homepage. No frontend changes needed.

### Workspace.jsx — exercise view

On mount (receives `courseId` prop):
1. `GET /api/courses/:courseId/chapters` → sidebar chapter/exercise list
2. User selects exercise → `GET /api/exercises/:exerciseId` → lazy loaded

Student submits code:
3. `POST /api/execute` → `{ passed, testResults, output }` → test results shown

### What GET /api/exercises/:id returns (safe subset)

```js
// exerciseRoutes.js strips sensitive fields before sending:
const { tests, sandboxSetup, ...safe } = ex;
res.json(safe);
// Client receives: id, order, title, description, instructions, initialCode, hints
// Students NEVER see: solution, tests, sandboxSetup
```

### What GET /api/courses/:id/chapters returns

```json
[
  {
    "id": "express-ch1",
    "order": 1,
    "title": "Express Basics & Routing",
    "description": "...",
    "exercises": [
      { "id": "ex-1-1", "order": 1, "title": "Your First Express Server", "description": "..." }
    ]
  }
]
```

This populates the sidebar. Exercise IDs here are used to lazy-load full exercise details.

---

## 8. Smoke Test System — CLI and UI

### CLI

```bash
cd server && npm test
```

Auto-discovers ALL exercises from curriculum.js (no registration needed). For each exercise: ACCEPT check, then REJECT check. Exit 0 = all pass, exit 1 = any failure.

### UI Dashboard

Open app → click **🔥 Smoke Tests** button (top-right of homepage).

Uses SSE streaming:
1. Browser opens `EventSource('http://localhost:5000/api/admin/smoke-tests/stream')`
2. Server emits: `start` (total count), `result` (per exercise as it completes), `complete` (summary)
3. Results stream in real-time — progress bar updates, rows appear one-by-one

### Adding a new course to smoke tests

Update these two files with the new course import and array entry:

`server/routes/adminRoutes.js` — both the GET SSE handler and POST handler:
```js
const { javascriptCourse, expressCourse, myNewCourse } = require('../curriculum');
const allExercises = [
  ...collectExercises(javascriptCourse),
  ...collectExercises(expressCourse),
  ...collectExercises(myNewCourse),
];
```

`server/test/smoke.test.js`:
```js
const { javascriptCourse, expressCourse, myNewCourse } = require('../curriculum');
const allExercises = [
  ...collectExercises(javascriptCourse),
  ...collectExercises(expressCourse),
  ...collectExercises(myNewCourse),
];
```

### Smoke test design rules

| Rule | Reason |
|------|--------|
| Tests must be deterministic | No `Date.now()`, `Math.random()`, real timers |
| Never test setTimeout ordering | Sandbox fires it synchronously (opposite of real Node.js) |
| asyncHandler exercises need `testMode: 'async'` | Sync `__request` returns before async errors propagate |
| Every test must fail with the broken stub | Ensures REJECT check passes |
| Check specific values, not just truthiness | `r.body.name !== 'Alice'` not `!r.body` |
| Always check HTTP status codes | Don't assume 200 = correct |

---

## 9. Common Pitfalls and Gotchas

### Pitfall 1: Server not restarted after curriculum.js changes

**Symptom:** New course/chapter/exercise doesn't appear in UI or API after being added.

**Cause:** `mockDb.js` is a singleton (`let instance = null`) built at process startup. Node.js module cache means curriculum.js is only evaluated once per process lifetime.

**Fix:** Stop the server process on port 5000 and restart with `node index.js`. Use `lsof -ti:5000` to find the PID, then stop that specific PID.

---

### Pitfall 2: asyncHandler error paths fail with testMode: 'sync'

**Symptom:** Tests checking 404/500 status return 200 instead. ACCEPT smoke check fails.

**Cause:** `asyncHandler = fn => (req,res,next) => Promise.resolve(fn(...)).catch(next)`. The sync `__request()` is blocking — it returns BEFORE `.catch(next)` fires. The error handler never runs.

**Fix:** Change `testMode: 'sync'` to `testMode: 'async'` AND update ALL test code from `__request(...)` to `await __requestAsync(...)`.

---

### Pitfall 3: Wrong course ID causes 404

**Symptom:** `GET /api/courses/my-course/chapters` returns 404.

**Cause:** The `id` in the curriculum course object must match exactly what the client sends in API calls.

Current IDs: `'javascript'` and `'expressjs'` (not `'express'`).

---

### Pitfall 4: Exercise ID collision silently overwrites data

**Symptom:** One exercise replaces another in mockDb; exercise can't be found by ID.

**Cause:** `mockDb._exerciseMap` uses exercise IDs as keys. Duplicate IDs silently overwrite the earlier entry.

**Fix:** Exercise IDs must be globally unique across ALL courses. Use conventions: `js-<ch>-<order>` for JavaScript, `ex-<ch>-<order>` for Express.js.

---

### Pitfall 5: REJECT smoke check fails — tests too lenient

**Symptom:** `REJECT smoke failed for [ex-X-Y] — Broken stub passed ALL tests`

**Cause:** Tests only verify something the broken stub can accidentally satisfy.

```js
// BAD — stub returns undefined; !undefined is truthy
if (!result) throw new Error('expected a result');

// GOOD — stub returns undefined; undefined !== 42
if (result !== 42) throw new Error('expected 42, got: ' + result);
```

---

### Pitfall 6: `sandboxSetup` missing for Express exercises

**Symptom:** `ReferenceError: require is not defined` during Express test execution.

**Cause:** Real `require` is blocked in the VM sandbox. MOCK_EXPRESS_SETUP installs a restricted version.

**Fix:** Set `sandboxSetup: MOCK_EXPRESS_SETUP` on any exercise using `require('express')`.

---

### Pitfall 7: `module.exports` not updated in curriculum.js

**Symptom:** `TypeError: Cannot destructure property 'myNewCourse' of undefined`.

**Fix:** The LAST line of `curriculum.js` must always export all courses:
```js
module.exports = { javascriptCourse, expressCourse, myNewCourse };
```

---

### Pitfall 8: `crypto` not available in sandbox

**Symptom:** `ReferenceError: crypto is not defined`

**Cause:** Node's `crypto` module is not injected into the VM context.

**Fix:** Use `btoa`/`atob` (available). Use `require('bcryptjs')` for password hashing. For PKCE-style challenges, implement simplified base64url encoding (see ex-10-1 for the pattern).

---

### Pitfall 9: Tests/solution accidentally leak to browser

**Symptom:** Students can find the solution in browser DevTools network tab.

**Cause:** `GET /api/exercises/:id` in `exerciseRoutes.js` strips `tests`, `sandboxSetup`, and `solution`. But a new endpoint that bypasses this would leak them.

**Fix:** Always use the destructuring strip pattern: `const { tests, sandboxSetup, ...safe } = ex; res.json(safe);`

---

### Pitfall 10: Wrong `order` values cause garbled sidebar

**Symptom:** Chapters or exercises appear in unexpected order in the sidebar.

**Cause:** `order` on chapters controls chapter ordering (independent sequence). `order` on exercises controls ordering within a chapter (resets to 1 per chapter). Both are 1-based integers.

---

## 10. Quick Reference

### Start dev environment

```bash
# API server (terminal 1):
cd server && node index.js

# React dev server (terminal 2):
cd client && npm start
```

### Run smoke tests

```bash
cd server && npm test
```

### API endpoints

| Method | URL | Returns |
|--------|-----|---------|
| GET | `/api/courses` | Array of course summaries |
| GET | `/api/courses/:courseId/chapters` | Chapters with exercise stubs (no solution/tests) |
| GET | `/api/exercises/:exerciseId` | Full exercise minus solution/tests |
| POST | `/api/execute` | `{ passed, testResults, output }` |
| GET | `/api/admin/smoke-tests/stream` | SSE stream of results (for UI) |
| POST | `/api/admin/smoke-tests` | Bulk JSON results (for CI scripts) |

### Course IDs

| Course | ID used in API |
|--------|----------------|
| JavaScript Mastery | `javascript` |
| Express.js Mastery | `expressjs` |

### Exercise ID conventions

| Course | Pattern | Examples |
|--------|---------|---------|
| JavaScript | `js-<chapter>-<order>` | `js-1-1`, `js-3-2` |
| Express.js | `ex-<chapter>-<order>` | `ex-1-1`, `ex-7-5` |
| New course | `<prefix>-<chapter>-<order>` | `react-2-1` |

### testMode decision tree

```
Does the exercise use async/await or Promises?
  No  --> testMode: 'sync'
  Yes --> Does it use asyncHandler or test error paths through next(err)?
            Yes --> testMode: 'async'  (REQUIRED)
            No  --> testMode: 'async'  (safest)
```

### Ports

| Service | Port |
|---------|------|
| API server | 5000 |
| React dev server | 3000 |

---

## Appendix A: Full Exercise Object Schema

```js
{
  // Required
  id: 'ex-1-1',                     // String — globally unique
  order: 1,                         // Number — display order within chapter
  title: 'Exercise Title',          // String

  // Shown to student (returned by GET /api/exercises/:id)
  description: '...',               // String — motivating context
  instructions: `...`,              // String — what to build
  initialCode: `// starter code`,   // String — shown in editor on load
  hints: ['hint 1', 'hint 2'],      // Array<string>

  // Server-side only (NEVER sent to browser)
  solution: `// full solution`,     // String — tested by ACCEPT smoke check
  testMode: 'sync',                 // 'sync' | 'async'
  sandboxSetup: MOCK_EXPRESS_SETUP, // String | undefined
  tests: [
    {
      description: 'Test name shown on failure', // String
      code: `// throw to fail, return to pass`   // String — runs in VM
    }
  ]
}
```

## Appendix B: Full Course Object Schema

```js
{
  id: 'course-id',           // String — used in all API routes
  title: 'Course Title',     // String
  description: '...',        // String — shown on course card
  icon: '⚡',               // String — emoji
  color: 'from-X to-Y',     // String — Tailwind gradient class
  chapters: [
    {
      id: 'course-ch1',      // String — unique within the file
      title: '...',          // String
      description: '...',    // String
      order: 1,              // Number — 1-based, sequential
      exercises: [ /* exercise objects */ ]
    }
  ]
}
```

## Appendix C: Files That Must Be Updated When Adding a Course

| File | What to change |
|------|---------------|
| `server/curriculum.js` | Add course object + add to `module.exports` |
| `server/mockDb.js` | Import new course + add to `this._courses` array |
| `server/routes/adminRoutes.js` | Import + add to `allExercises` in both route handlers |
| `server/test/smoke.test.js` | Import + add to `allExercises` array |
| `AGENT_TASKS.md` | Log the session work |
| `ticket.md` | Update with acceptance criteria |

**No frontend changes required** — CourseSelect.jsx dynamically renders whatever `/api/courses` returns.

---

*Last updated: Session 4 | 56 exercises | 112/112 smoke tests passing*

