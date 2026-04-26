# Project Guide

> **Vision:** An in-browser coding school where students learn by doing — every concept is a runnable exercise with automated pass/fail feedback. No servers to install, no setup friction.

---

## Architecture

```
Browser (React + Monaco editor)
  └─ POST /api/execute  ──►  VM sandbox (testRunner.js)
                                └─ runs student code + solution tests
                                └─ returns { passed, results[] }

GET /api/courses        ──►  mockDb (reads curriculum at startup)
GET /api/exercises/:id  ──►  strips solution/tests before sending to browser
```

**Single source of truth:** All course/chapter/exercise data lives in  
`server/curriculum.js` (JS course) and `server/curriculum/express/ch*.js` (Express course).

`mockDb.js` is a **singleton** — it builds an in-memory map at process start. **Restart the server after every curriculum change.**

---

## How to Add a New Course

**5 steps, ~15 minutes:**

### 1. Create the course file
`server/curriculum/<courseName>.js` — follow the Express chapter pattern exactly:

```js
'use strict';
const MOCK_EXPRESS_SETUP = require('../sandbox-setup'); // omit if pure JS course

module.exports = {
  id: 'angular',                    // URL-safe, matches API route param
  title: 'Angular Mastery',
  description: 'One sentence.',
  icon: '🅰️',
  color: 'from-red-500 to-pink-600', // Tailwind gradient
  chapters: [
    require('./angular/ch1-components'),
    require('./angular/ch2-services'),
    // ...
  ]
};
```

### 2. Register in `server/mockDb.js`
```js
const angularCourse = require('./curriculum/angular');
// ...
this._courses = [javascriptCourse, expressCourse, angularCourse];
```

### 3. Register in `server/routes/adminRoutes.js`
```js
const angularCourse = require('../curriculum/angular');
// In BOTH route handlers (SSE and POST):
const allExercises = [
  ...collectExercises(javascriptCourse),
  ...collectExercises(expressCourse),
  ...collectExercises(angularCourse),
];
```

### 4. Register in `server/test/smoke.test.js`
```js
const angularCourse = require('../curriculum/angular');
const allExercises = [
  ...collectExercises(javascriptCourse),
  ...collectExercises(expressCourse),
  ...collectExercises(angularCourse),
];
```

### 5. Restart server + run smoke tests
```bash
# Kill server on port 5000, then:
cd server && node index.js &
npm test   # must be green
```

No frontend changes needed — the course card appears automatically.

---

## How to Add a Chapter

Create `server/curriculum/<course>/ch<N>-<slug>.js`:

```js
'use strict';
const MOCK_EXPRESS_SETUP = require('../sandbox-setup'); // only for Express exercises

module.exports = {
  id: 'angular-ch1',
  order: 1,
  title: 'Components',
  description: 'What this chapter covers and why it matters.',
  exercises: [ /* see below */ ]
};
```

Then add `require('./ch1-components')` to the course's `chapters` array.

---

## How to Add an Exercise

Add an object to a chapter's `exercises` array. This is the complete schema:

```js
{
  id: 'ng-1-1',          // GLOBALLY unique across ALL courses — never reuse
  order: 1,              // 1-based, within this chapter only
  title: 'Your First Component',
  description: 'One motivating sentence. Why does this matter?',
  instructions: `What to build. Use backtick string. Markdown-ish is fine.`,
  initialCode: `// Starter code the student sees\nfunction todo() {}`,
  hints: [
    'Vague nudge',
    'More specific',
    'Nearly the answer',
  ],
  solution: `// Complete working solution — NEVER sent to browser`,
  testMode: 'sync',       // 'sync' for normal code; 'async' for Promise/async-await exercises
  sandboxSetup: MOCK_EXPRESS_SETUP,  // ONLY for Express exercises; omit for pure JS
  tests: [
    { description: 'todo() returns 42', code: `if(todo()!==42) throw new Error('got '+todo());` },
  ]
}
```

**Exercise rules:**
- `id` must be globally unique — check all other courses before reusing
- `order` resets to 1 per chapter
- `solution` + `tests` are stripped server-side before sending to browser
- Always write at least 2 tests (happy path + one edge/failure case)

---

## Validation Pattern

This is how every exercise is tested. **Don't change this pattern — it works.**

### How it works
1. Student submits code → `POST /api/execute`
2. Server runs code + each test snippet in a VM sandbox
3. Each test throws on failure, returns void on pass
4. Browser shows pass/fail per test with the `description` as the label

### Test snippet rules
```js
// ✅ GOOD — throws a specific message with the actual value
if (result !== 42) throw new Error('expected 42, got: ' + result);

// ❌ BAD — doesn't throw, so failure is silent
const ok = result === 42;

// ❌ BAD — too lenient, broken stub can accidentally pass
if (!result) throw new Error('expected a result');
```

### `testMode: 'sync'` vs `testMode: 'async'`
| Mode | Use when | Test code uses |
|------|----------|----------------|
| `'sync'` | Pure JS or Express with no async route handlers | `__request(...)` |
| `'async'` | Any `async` handler, `asyncHandler` wrapper, Promise chains | `await __requestAsync(...)` |

> **Pitfall:** If an exercise uses `asyncHandler` but `testMode: 'sync'`, error paths (404/500) return 200. Always use `'async'` + `__requestAsync` for async handlers.

### Express exercises — `__request` helper
```js
// Sync test
const r = __request('GET', '/path');
const r = __request('POST', '/path', { body: { key: 'value' }, headers: { authorization: 'Bearer token' } });
// r = { status: 200, body: {...}, headers: {...} }

// Async test (testMode: 'async')
const r = await __requestAsync('GET', '/path');
```

### Run smoke tests
```bash
cd server && npm test
# Expected: ✅ All smoke tests passed
```

Or open the browser → **🔥 Smoke Tests** button on the course select page.

---

## Key Pitfalls

| # | Pitfall | Fix |
|---|---------|-----|
| 1 | **Curriculum change not reflected in API** | Restart the server — `mockDb` is a singleton loaded at startup |
| 2 | **`asyncHandler` routes return 200 on errors** | Use `testMode: 'async'` + `await __requestAsync(...)` |
| 3 | **`ReferenceError: require is not defined`** | Add `sandboxSetup: MOCK_EXPRESS_SETUP` to Express exercises |
| 4 | **Duplicate exercise ID** | IDs must be globally unique — check all courses |
| 5 | **REJECT smoke fails (stub accidentally passes)** | Make tests assert exact values, not just truthiness |
| 6 | **Solution/tests leak to browser** | Never add a route that bypasses `exerciseRoutes.js` stripping |
| 7 | **Sandbox has no `crypto`** | Use `btoa`/`atob` or `require('bcryptjs')` instead |

---

## What to Follow

- **Chapter file pattern:** Look at `server/curriculum/express/ch14-advanced-middleware.js` — this is the gold standard
- **Test assertions:** Exact value checks with `throw new Error('got: ' + actual)`
- **IDs:** `js-<ch>-<ex>` for JavaScript, `ex-<ch>-<ex>` for Express, `ng-<ch>-<ex>` for Angular
- **Chapter order field:** Must match the file's position in the course chapters array

## What to Avoid

- Async route handlers with `testMode: 'sync'`
- Tests that only check truthiness (`if (!result)`)
- Hard-coding course lists anywhere except the 3 registered files (`mockDb.js`, `adminRoutes.js`, `smoke.test.js`)
- Adding comments or docstrings to code you didn't change
- Over-engineering: one chapter = one file, no shared abstractions across chapters
