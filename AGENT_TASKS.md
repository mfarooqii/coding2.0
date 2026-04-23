# 🤖 Agent Tasks

> **How this file works:** At the start of every session, the AI agent reads this file to understand:
> - What ticket is currently in-flight
> - What tasks are done vs pending
> - What decisions were made and why
>
> At the end of each session, the agent updates this file with:
> - Tasks completed
> - Decisions made
> - What's next
>
> This is the handoff doc between sessions. Treat it like a shift log.

---

## 📋 Current Ticket

**Ticket:** Add First 20 Course Exercises  
**Type:** `exercise`  
**Status:** `Done` ✅

**Goal:** Expand the course platform with 20 new exercises that take students from JS fundamentals through authentication, API design, and production patterns — mirroring the EXPRESS_COURSE_PLAN.md outline.

---

## ✅ Session 1 — Infrastructure & Smoke Tests
**Completed:**
- Fixed 8 bugs in `server/utils/testRunner.js` and `server/curriculum.js` MOCK_EXPRESS_SETUP
- All 52 smoke tests now pass (`cd server && npm test`)
- Rewrote MOCK_EXPRESS_SETUP: full handler chains, error middleware, Router.use(), __requestAsync, __makeCtx helper

**Key decisions:**
- Student code always runs synchronously at VM top-level (not in async IIFE) — prevents function hoisting bugs
- Error middleware (4-param) is skipped in normal chain, invoked only on `next(err)`
- `Router.use('/prefix', router)`: path `/` + prefix = prefix (not `prefix/`)

---

## ✅ Session 2 — Smoke Test UI, Ticket & Course Plan
**Completed:**
- Created `server/routes/adminRoutes.js` — `POST /api/admin/smoke-tests` endpoint
- Created `client/src/pages/SmokeTests.jsx` — smoke test dashboard
- Wired into `App.jsx` + `CourseSelect.jsx` (🔥 Smoke Tests button in header)
- Created `ticket.md` template at repo root
- Created `EXPRESS_COURSE_PLAN.md` — 10-part senior course plan (~1000 lines)
- Updated `EXERCISE_CHECKLIST.md` with UI, auto-discovery, ticket workflow

**Current state:**
- 26 exercises total: JS Course (13) + Express Course (13)
- 52/52 smoke tests passing

---

## ✅ Session 3 — Adding 20 Exercises (COMPLETE)

### Completed this session:
- [x] Create AGENT_TASKS.md (this file)
- [x] Extend MOCK_EXPRESS_SETUP with `jsonwebtoken` + `bcryptjs` sandbox mocks
- [x] Add JavaScript Chapter 6: Error Handling & Debugging (4 exercises: js-6-1..js-6-4)
- [x] Add Express Chapter 5: Authentication & Security (6 exercises: ex-5-1..ex-5-6)
- [x] Add Express Chapter 6: API Design (5 exercises: ex-6-1..ex-6-5)
- [x] Add Express Chapter 7: Production Patterns (5 exercises: ex-7-1..ex-7-5)
- [x] **All 92/92 smoke tests green** ✅
- [x] Update ticket.md + EXERCISE_CHECKLIST.md + AGENT_TASKS.md

### Bugs fixed during this session:
| Bug | Root cause | Fix |
|-----|-----------|-----|
| `r.headers` undefined in tests | `res.set()` was a no-op; `result()` didn't return headers | Updated `__makeCtx`: `_resHeaders` map + `result()` returns `headers` |
| CORS OPTIONS preflight → 404 | `__request` bailed early before running middleware | Removed early bail; fallback 404 is now a route handler appended after middleware |
| `process is not defined` | `process` not in VM sandbox | Added `process: { env: {}, uptime: () => 0 }` to testRunner.js sandbox |

### Technical notes:
- `require('jsonwebtoken')` → `__jwtMock` (btoa/atob-based, deterministic)
- `require('bcryptjs')` → `__bcryptMock` (async, deterministic: `$2b$<rounds>$<btoa(password)>`)
- `process.env` in sandbox starts empty `{}` — tests can set/delete keys freely
- `res.header()` aliased to `res.set()` for compatibility

---

## 🔜 Next Session — Session 4 (planned)
- Implement exercises from Part 3 (Data/Persistence) using in-memory patterns
- Start Project 1: DevBlog API scaffolding
- Add OIDC conceptual exercises (ex-8-x) — pure logic, no external HTTP
- Add SAML conceptual exercises (ex-9-x)

---

## ✅ Session 4 — SSE Smoke Tests + Ch8/9/10 (COMPLETE)

### Completed this session:
- [x] Fixed smoke test UI "flash" — replaced bulk POST with SSE streaming
  - Server: Added `GET /api/admin/smoke-tests/stream` (text/event-stream) to `adminRoutes.js`
  - Client: Rewrote `SmokeTests.jsx` to use `EventSource` with live progress bar + per-exercise streaming rows
- [x] Updated existing Ch1-Ch4 exercise descriptions to casual, motivating tone with "how to think" framing
- [x] Add Express Ch8: Node.js Internals (4 exercises: ex-8-1..ex-8-4)
- [x] Add Express Ch9: Architecture Patterns (3 exercises: ex-9-1..ex-9-3)
- [x] Add Express Ch10: OIDC Fundamentals (3 exercises: ex-10-1..ex-10-3)
- [x] **All 112/112 smoke tests green** ✅
- [x] Updated ticket.md + EXERCISE_CHECKLIST.md + AGENT_TASKS.md

### Bugs fixed during this session:
| Bug | Root cause | Fix |
|-----|-----------|-----|
| ex-8-1/8-4/9-x ACCEPT failing | asyncHandler errors are async — sync `__request` returns before Promise chain catches | Changed to `testMode: 'async'` + `__requestAsync` |
| ex-8-2 microtask order wrong | VM sandbox `setTimeout` fires synchronously (before microtask queue) | Redesigned as "Promise Chaining & Error Recovery" (tests Promise chains, not timer order) |
| Smoke test UI flash | React batches setState; 80ms tests complete before repaint | Replaced with SSE streaming — results appear one-by-one in real time |

### Technical notes:
- SSE endpoint: `GET /api/admin/smoke-tests/stream` with `Content-Type: text/event-stream`, keeps POST for CI
- EventSource cleanup: `useRef(esRef)` in SmokeTests.jsx — closed on unmount and before re-run
- PKCE exercise (ex-10-1): uses `btoa(reversed)` + url-safe replace instead of real SHA-256 (no crypto.subtle in sandbox)
- Architecture exercises (Ch9) all use `asyncHandler` pattern — tests use async mode
- Ch10 OIDC exercises are mostly standalone (pure JS) except ex-10-3 which uses Express sandbox

---

## 🔜 Next Session — Session 5 (planned)
- Add SAML exercises (SAML SP integration, assertions, signing concepts)
- Start Project 1: DevBlog API (full CRUD + JWT auth, realistic codebase)
- Consider adding Ch11: Testing & Debugging (unit tests, integration tests, debug tooling)
- Consider adding Ch12: SQL/Postgres patterns (in-memory ORM simulation)

---

## Architecture Quick Reference

```
server/curriculum.js     — ALL exercise data (MOCK_EXPRESS_SETUP + courses)
server/utils/testRunner.js — VM sandbox engine
server/test/smoke.test.js  — 52+ test suite (auto-discovers from curriculum)
server/routes/adminRoutes.js — POST /api/admin/smoke-tests (powers UI)
client/src/pages/SmokeTests.jsx — Smoke test dashboard UI
EXERCISE_CHECKLIST.md    — Rules for adding exercises
ticket.md                — Current work ticket (fill before coding)
EXPRESS_COURSE_PLAN.md   — 10-part course design doc
```

**Smoke test command:**
```bash
cd server && npm test
# Expected: ✅ All 112 smoke tests passed (56 exercises × 2 checks)
```

**Start dev server:**
```bash
cd server && node index.js &
cd client && npm start
```

**Rule:** Every new exercise must pass ACCEPT + REJECT smoke checks before merging.
