# 🎫 Current Ticket

> **How to use this file:** Update this file at the start of every ticket. It's your contract with yourself.
> When smoke tests are green and all acceptance criteria are checked, you're done.
> Commit this file with your changes so reviewers see what was intended.

---

## Ticket

**Title:** Add 10 exercises (Ch8–Ch10) + fix smoke test UI flash + update Ch1-4 tone

**Type:** `exercise + bug + ux`

**Goal:**
Expand the course from 46 to 56 exercises (Ch8: Node.js Internals, Ch9: Architecture Patterns, Ch10: OIDC Fundamentals). Fix the smoke test UI "flash" bug using SSE streaming. Improve exercise descriptions in Ch1-Ch4 to match the course's casual, motivating tone.

---

## Acceptance Criteria

- [x] Smoke test UI streams results in real-time via SSE (no more "flash")
- [x] Live progress bar and per-exercise rows stream in as tests complete
- [x] Express Ch8 added: ex-8-1 (asyncHandler), ex-8-2 (Promise Chaining), ex-8-3 (Module Singleton), ex-8-4 (asyncHandler Real Route)
- [x] Express Ch9 added: ex-9-1 (Service Layer), ex-9-2 (Repository Pattern), ex-9-3 (Dependency Injection)
- [x] Express Ch10 added: ex-10-1 (PKCE), ex-10-2 (JWT Claims Validation), ex-10-3 (OIDC Discovery)
- [x] Ch1-Ch4 exercise descriptions updated to casual/motivating tone with "how to think" framing
- [x] All 112 smoke tests pass (56 exercises × 2 checks each)

---

## Smoke Test Checklist

- [x] `cd server && npm test` → **112/112 smoke tests pass**
- [x] ACCEPT check passes for all 10 new exercises
- [x] REJECT check passes for all 10 new exercises
- [x] Async exercises use `testMode: 'async'` with `__requestAsync` (required for asyncHandler error paths)
- [x] Existing Ch1-Ch7 exercises unaffected by description updates

---

## Edge Cases Considered

- [x] asyncHandler error propagation: requires `testMode: 'async'` — sync __request can't catch Promise-based errors from asyncHandler
- [x] VM sandbox setTimeout fires synchronously: ex-8-2 redesigned from "event loop order" to "Promise chaining & error recovery" to be reliably testable
- [x] PKCE exercise: no `crypto.subtle` in sandbox — simplified base64url transform (reverse + btoa + url-safe replace) teaches structural concept
- [x] SSE endpoint: explicit `Access-Control-Allow-Origin: *` header for cross-origin EventSource (React dev server on port 3000)
- [x] EventSource cleanup: `useRef` ensures SSE connection closes on component unmount and before re-run

---

## Approach / Notes

- SSE fix: replaced bulk POST response with GET SSE stream; each exercise emits a `result` event as it completes
- SmokeTests.jsx rewritten: EventSource + `results[]` accumulation + live progress bar + elapsed time
- New chapters keep educational "how to think" framing inline with instructions
- Ch9 exercises use `asyncHandler` pattern throughout for real-world consistency
- Ch10 OIDC exercises are standalone (no Express dependency) except ex-10-3

---

## Debugging Log

| What happened | Root cause | Fix applied |
|---------------|-----------|-------------|
| ex-8-1/8-4/9-1-9-3 ACCEPT failing | asyncHandler errors are async — sync __request returns before Promise catches | Changed to testMode: 'async' + __requestAsync |
| ex-8-2 microtask order wrong | VM sandbox setTimeout fires synchronously (before microtasks) | Redesigned as Promise Chaining & Error Recovery exercise |
| SmokeTests flash | React batches setLoading state change + 80ms tests = no visible loading | Replaced with SSE streaming; results populate one-by-one |

---

## Status

`Done` ✅

**Done when:** smoke tests green + acceptance criteria all checked ✅
