# Exercise Checklist

> **⚠️ Read [`AGENT_START_HERE.md`](./AGENT_START_HERE.md) before adding any exercises.**
> It has the reading order and update protocol that every agent must follow.

Every exercise added to this platform **must pass both smoke tests** before being merged.
No exceptions. This ensures exercises accept _any_ correct solution and reject clearly wrong ones.

---

## 📝 Keeping This File Accurate

**When you add exercises:** Update the "Current exercise coverage" table at the bottom of this file.
Add the new rows immediately — don't defer it. A stale table misleads the next agent.

**When you change the smoke test rules:** Update the rules tables in this file.

---

## Run the smoke tests (CLI)

```bash
cd server
npm test
```

Expected output: `✅ All smoke tests passed — every exercise is bulletproof!`

## Run the smoke tests (UI)

Open the app in your browser → click **🔥 Smoke Tests** (top-right of the course select page).

The dashboard shows ACCEPT + REJECT status for every exercise. Failing rows are highlighted red
with expandable details. Use **Run Again** to re-run after making changes.

---

## Smoke test auto-discovery

**No manual registration required.** The smoke test suite auto-discovers every exercise from
`server/curriculum.js` by importing `javascriptCourse` and `expressCourse`. Adding an exercise
to the curriculum automatically includes it in the next smoke test run.

---

## Adding a new exercise — required steps

- [ ] Add the exercise object to `server/curriculum.js` (inside the correct course/chapter array)
- [ ] Write a correct `solution` string
- [ ] Write at least 2 `tests` — cover the happy path and at least one error/edge case
- [ ] Run `npm test` from `server/` (or open the Smoke Tests UI) and confirm **both** checks pass:
  - **ACCEPT** — the provided `solution` must pass all test cases
  - **REJECT** — a broken stub (functions returning `undefined`) must fail at least one test case
- [ ] Verify the exercise renders correctly in the UI (title, description, instructions, hints, initial code)
- [ ] Update `ticket.md` — mark the ticket as Done once smoke tests are green

---

## Validating a ticket with smoke tests

Smoke tests are the final gate before a ticket is considered done:

1. Open `ticket.md` — fill in the exercise ID(s) being added/modified
2. Run smoke tests: `cd server && npm test`
3. All **112+ checks** must pass (number grows as exercises are added)
4. Mark the `## Smoke Test Checklist` section in `ticket.md` as complete
5. Done ✅

---

## Smoke test design rules

| Rule | Why |
|------|-----|
| Every test must be deterministic | Avoid `Date.now()`, random values, or real timers |
| Do not rely on actual elapsed time | `setTimeout` is mocked to fire immediately in the sandbox |
| Use `new Promise(()=>{})` for "never resolves" in timeout tests | The mock fires all timers at once, so a long delay is not "slow" |
| Express exercises must cover per-route middleware | The mock runs full handler chains — test that middleware actually blocks bad requests |
| Async exercises must use `testMode: 'async'` and `await __requestAsync(...)` | The synchronous `__request` cannot catch Promise-based errors from `asyncHandler` |
| `function` declarations in async exercises work fine | Student code always runs at the top level of the VM context — no IIFE wrapper |

---

## Infrastructure reference

| File | Purpose |
|------|---------|
| `server/curriculum.js` | All course/exercise data, solutions, tests, and `MOCK_EXPRESS_SETUP` |
| `server/utils/testRunner.js` | VM sandbox engine that runs student code and test snippets |
| `server/test/smoke.test.js` | Smoke test suite (ACCEPT + REJECT for every exercise) |
| `server/routes/adminRoutes.js` | `POST /api/admin/smoke-tests` — API powering the UI dashboard |
| `client/src/pages/SmokeTests.jsx` | In-browser smoke test dashboard |

### `MOCK_EXPRESS_SETUP` capabilities

- `require('express')` → mock Express factory  
- `app.use(fn)` → global middleware  
- `app.use('/prefix', router)` → mount router with prefix  
- `router.use('/prefix', subRouter)` → nest routers (supports `/api/v1/users` style paths)  
- All HTTP verbs store **full** handler arrays (per-route middleware chains work)  
- `__request(method, path, options)` → synchronous HTTP simulation  
- `__requestAsync(method, path, options)` → async HTTP simulation (use for `asyncHandler` exercises)  
- Error middleware (4-param) is skipped in normal flow and invoked on `next(err)` or thrown errors  

---

## Current exercise coverage

> **⚠️ Update this table whenever exercises are added.** Add the row, update the total count.

| Course | Chapter | Exercises | Status |
|--------|---------|-----------|--------|
| JavaScript Mastery | Ch1: Variables, Types & Scope | js-1-1, js-1-2, js-1-3 | ✅ |
| JavaScript Mastery | Ch2: Functions & Closures | js-2-1, js-2-2, js-2-3, js-2-4 | ✅ |
| JavaScript Mastery | Ch3: Arrays, Objects & Functional Patterns | js-3-1, js-3-2, js-3-3 | ✅ |
| JavaScript Mastery | Ch4: Async JavaScript | js-4-1, js-4-2, js-4-3 | ✅ |
| JavaScript Mastery | Ch5: Classes, OOP & Modern Patterns | js-5-1, js-5-2 | ✅ |
| JavaScript Mastery | Ch6: Error Handling & Debugging | js-6-1, js-6-2, js-6-3, js-6-4 | ✅ |
| JavaScript Mastery | Ch7–Ch11 | *planned — see TICKETS_BACKLOG.md T2* | 🔴 |
| Express.js Mastery | Ch1: Express Basics & Routing | ex-1-1, ex-1-2, ex-1-3, ex-1-4 | ✅ |
| Express.js Mastery | Ch2: Middleware | ex-2-1, ex-2-2, ex-2-3 | ✅ |
| Express.js Mastery | Ch3: REST API Design | ex-3-1, ex-3-2 | ✅ |
| Express.js Mastery | Ch4: Real-World Patterns | ex-4-1, ex-4-2 | ✅ |
| Express.js Mastery | Ch5: Authentication & Security | ex-5-1, ex-5-2, ex-5-3, ex-5-4, ex-5-5, ex-5-6 | ✅ |
| Express.js Mastery | Ch6: API Design Excellence | ex-6-1, ex-6-2, ex-6-3, ex-6-4, ex-6-5 | ✅ |
| Express.js Mastery | Ch7: Production Patterns | ex-7-1, ex-7-2, ex-7-3, ex-7-4, ex-7-5 | ✅ |
| Express.js Mastery | Ch8: Node.js Internals | ex-8-1, ex-8-2, ex-8-3, ex-8-4 | ✅ |
| Express.js Mastery | Ch9: Architecture Patterns | ex-9-1, ex-9-2, ex-9-3 | ✅ |
| Express.js Mastery | Ch10: OIDC Fundamentals | ex-10-1, ex-10-2, ex-10-3 | ✅ |
| Express.js Mastery | Ch11: Testing & Debugging | ex-11-1, ex-11-2, ex-11-3 | ✅ |
| Express.js Mastery | Ch12: Data Patterns | ex-12-1, ex-12-2, ex-12-3 | ✅ |
| Express.js Mastery | Ch13: Event-Driven Design | ex-13-1, ex-13-2, ex-13-3 | ✅ |
| Express.js Mastery | Ch14: Advanced Middleware | ex-14-1, ex-14-2, ex-14-3 | ✅ |
| Express.js Mastery | Ch15: Security Patterns | ex-15-1, ex-15-2, ex-15-3, ex-15-4, ex-15-5, ex-15-6 | ✅ |
| Angular Mastery | Ch1–Ch10 | *planned — see TICKETS_BACKLOG.md T3* | 🔴 |

**Currently active: 42 Express + 25 JS = 67 exercises — 135 smoke test checks**

> The `npm test` output will always show the live count — use that as the authoritative number.
