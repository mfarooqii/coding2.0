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
```

**Start dev server:**
```bash
cd server && node index.js &
cd client && npm start
```

**Rule:** Every new exercise must pass ACCEPT + REJECT smoke checks before merging.
