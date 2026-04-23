# 🎫 Current Ticket

> **How to use this file:** Update this file at the start of every ticket. It's your contract with yourself.
> When smoke tests are green and all acceptance criteria are checked, you're done.
> Commit this file with your changes so reviewers see what was intended.

---

## Ticket

**Title:** Add 20 new exercises — JS Ch6 + Express Ch5/6/7

**Type:** `exercise`

**Goal:**
Expand the course from 26 exercises to 46 by adding JavaScript Ch6 (Error Handling & Debugging) and Express Ch5 (Auth), Ch6 (API Design), Ch7 (Production Patterns).

---

## Acceptance Criteria

- [x] JavaScript Ch6 added: js-6-1 (Custom Errors), js-6-2 (Async Patterns), js-6-3 (Generators), js-6-4 (Debugging Detective)
- [x] Express Ch5 added: ex-5-1 (bcrypt), ex-5-2 (JWT), ex-5-3 (Auth Middleware), ex-5-4 (RBAC), ex-5-5 (Refresh Tokens), ex-5-6 (Token Introspection)
- [x] Express Ch6 added: ex-6-1 (Validation), ex-6-2 (Error Responses), ex-6-3 (Pagination), ex-6-4 (Filtering/Sorting), ex-6-5 (Serializers)
- [x] Express Ch7 added: ex-7-1 (Request ID), ex-7-2 (CORS), ex-7-3 (Health Checks), ex-7-4 (Config), ex-7-5 (Error Chain)
- [x] `MOCK_EXPRESS_SETUP` extended with JWT + bcrypt mocks
- [x] `process.env` + `process.uptime()` available in VM sandbox
- [x] Response headers (`res.set()`) captured and returned in test results
- [x] All 92 smoke tests pass (46 exercises × 2 checks each)

---

## Smoke Test Checklist

- [x] `cd server && npm test` → **92/92 smoke tests pass**
- [x] ACCEPT check passes for all 20 new exercises
- [x] REJECT check passes for all 20 new exercises
- [x] Infrastructure changes (testRunner.js, MOCK_EXPRESS_SETUP) don't regress existing exercises

---

## Edge Cases Considered

- [x] OPTIONS preflight (CORS): global middleware must run before route lookup for 204 to work
- [x] `process.env` in VM sandbox: injected as `{ env: {}, uptime: () => 0 }` (no real Node.js process exposure)
- [x] Response headers: `res.set(k, v)` and `res.set({...})` both captured; keys lowercased for consistent access
- [x] bcrypt mock: deterministic hash (`$2b$<rounds>$<btoa(password)>`) for testability
- [x] JWT mock: `TokenExpiredError` vs `JsonWebTokenError` distinguished by `exp` field

---

## Approach / Notes

- Extended `__makeCtx` to track `_resHeaders`, updated `result()` to return `{ status, body, headers }`
- Updated `__request` and `__requestAsync` to always run global middleware (no early 404 bail-out)
- Added `process: { env: {}, uptime: () => 0 }` to VM sandbox in `testRunner.js`
- Added `__jwtMock` and `__bcryptMock` to `MOCK_EXPRESS_SETUP`; `require()` extended for `'jsonwebtoken'`, `'bcryptjs'`, `'bcrypt'`

---

## Debugging Log

| What happened | Root cause | Fix applied |
|---------------|-----------|-------------|
| ex-7-1/7-2: `headers: undefined` in tests | `res.set()` was a no-op; `result()` didn't return headers | Updated `__makeCtx` to track `_resHeaders` |
| ex-7-2: OPTIONS preflight returned 404 | `__request` bailed on `if (!route)` before running middleware | Removed early bail; fallback 404 is now a route handler appended after middleware |
| ex-7-3/7-4: `process is not defined` | `process` not in VM sandbox | Added safe `process` mock to testRunner.js sandbox |

---

## Status

`Done` ✅

**Done when:** smoke tests green + acceptance criteria all checked ✅
