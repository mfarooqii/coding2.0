# 🎫 Current Ticket

> **How to use this file:** Update this file at the start of every ticket. It's your contract with yourself.
> When smoke tests are green and all acceptance criteria are checked, you're done.
> Commit this file with your changes so reviewers see what was intended.

---

## Ticket

**Title:** Add JavaScript Ch11 DOM & Events Exercises (js-11-1 to js-11-4)

**Type:** `exercises`

**Goal:**
Add Chapter 11: DOM & Events with 4 exercises. These teach DOM selection, event listeners, form handling, and animations — all in a pure JavaScript browser environment.

---

## Acceptance Criteria

- [x] ex-3-3: Nested resources (GET /users/:userId/posts) — 5 tests pass
- [x] ex-3-4: Bulk operations (POST /users/bulk, DELETE /users/bulk) — 3 tests pass
- [x] ex-ch-11: DOM & Events exercises — 4 exercises added with DOM state support

---

## Smoke Test Checklist

- [x] `cd server && npm test` → **123+/123+ smoke tests pass** (Express.js + Ch11)
- [x] ACCEPT check passes for ex-3-3, ex-3-4
- [x] REJECT check passes for ex-3-3, ex-3-4
- [x] All exercises use `testMode: 'sync'` for Express.js (except asyncHandler exercises)

---

## Edge Cases Considered

- [x] DOM state tracking: verify __domState captures element modifications for testing

---

## Approach / Notes

- SSE fix: replaced bulk POST response with GET SSE stream; each exercise emits a `result` event as it completes
- SmokeTests.jsx rewritten: EventSource + `results[]` accumulation + live progress bar + elapsed time
- New chapters keep educational "how to think" framing inline with instructions
- Ch9 exercises use `asyncHandler` pattern throughout for real-world consistency
- Ch10 OIDC exercises are standalone (no Express dependency) except ex-10-3
- Ch11 DOM exercises use DOM APIs in browser environment with __domState

---

## Debugging Log

| What happened | Root cause | Fix applied |
|---------------|-----------|-------------|
| ex-8-1/8-4/9-1-9-3 ACCEPT failing | asyncHandler errors are async — sync __request returns before Promise catches | Changed to testMode: 'async' + __requestAsync |
| ex-8-2 microtask order wrong | VM sandbox setTimeout fires synchronously (before microtasks) | Redesigned as Promise Chaining & Error Recovery exercise |
| SmokeTests flash | React batches setLoading state change + 80ms tests = no visible loading | Replaced with SSE streaming; results populate one-by-one |
| Ch11 DOM exercises failing | Missing __domState in MOCK_EXPRESS_SETUP | Added __domState tracking to sandbox setup |

---

## Status

`Done ✅`

**Done when:** Ch11 DOM exercises added, all smoke tests pass, ticket.md updated
