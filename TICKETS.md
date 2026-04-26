# Tickets

> Pick a ticket → read [PROJECT.md](./PROJECT.md) → update [ticket.md](./ticket.md) → code → smoke tests green → done.

---

## Active

| Ticket | Status |
|--------|--------|
| T1 — Expand Express.js Course | 🔶 In progress |
| T2 — Expand JavaScript Course | 🔶 In progress |

---

## T1 — Expand Express.js Course

**Goal:** Fill coverage gaps. Currently 16 chapters, ~70 exercises.

**Steps to add a chapter:**
1. Create `server/curriculum/express/ch<N>-<slug>.js` following the ch14 pattern
2. Add `require('./ch<N>-<slug>')` to `server/curriculum/express/index.js` `ALL_CHAPTERS` array
3. Run `npm test` — must stay green

**Remaining gaps:**
- [ ] REST depth: nested resources, bulk operations, pagination (ch3 has only 2 exercises)
- [ ] Database integration patterns (mock DB queries, transactions)
- [ ] File upload handling (multipart, streaming)
- [ ] WebSockets (beyond basic SSE)

---

## T2 — Expand JavaScript Course

**Goal:** Bring JS course to 10+ chapters. Currently 6 chapters.

**Steps to add a chapter:**
1. Add chapter object directly to `server/curriculum.js` inside `javascriptCourse.chapters`
2. Follow the existing JS chapter pattern (pure JS, no `sandboxSetup`)
3. Run `npm test` — must stay green

**Planned chapters:**
- [ ] Ch7 — Modules & Bundling (import/export, dynamic import, tree shaking)
- [ ] Ch8 — Iterators & Generators
- [ ] Ch9 — Proxy & Reflect
- [ ] Ch10 — TypeScript Fundamentals

---

## T3 — Angular Course

**Goal:** New course from scratch. Follow the "Add a New Course" steps in [PROJECT.md](./PROJECT.md).

**Pre-work:**
- Create `server/curriculum/angular/` directory
- Create `server/curriculum/angular.js` (course index)
- Register in `mockDb.js`, `adminRoutes.js`, `smoke.test.js`

**Planned chapters:**
- [ ] Ch1 — Components & Templates
- [ ] Ch2 — Services & Dependency Injection
- [ ] Ch3 — Routing & Navigation
- [ ] Ch4 — Reactive Forms
- [ ] Ch5 — HTTP Client & Interceptors
- [ ] Ch6 — RxJS Fundamentals
- [ ] Ch7 — State Management (NgRx)
- [ ] Ch8 — Testing Angular Apps

**Exercise IDs:** use `ng-<ch>-<ex>` (e.g. `ng-1-1`, `ng-2-3`)

---

## T4 — React Course

**Planned chapters:**
- [ ] Ch1 — JSX & Components
- [ ] Ch2 — Hooks (useState, useEffect, useRef)
- [ ] Ch3 — Context & State Management
- [ ] Ch4 — React Router
- [ ] Ch5 — Performance (memo, useMemo, useCallback)
- [ ] Ch6 — Testing with React Testing Library

**Exercise IDs:** use `react-<ch>-<ex>`  
**Status:** 🔴 Not started — begin after T3

---

## T5 — Python Course

**Planned chapters:**
- [ ] Ch1 — Python Basics & Data Types
- [ ] Ch2 — Functions & Decorators
- [ ] Ch3 — Classes & OOP
- [ ] Ch4 — Async Python (asyncio)
- [ ] Ch5 — FastAPI Basics

**Note:** Python exercises will need a different sandbox (can't use MOCK_EXPRESS_SETUP). Design a `MOCK_FASTAPI_SETUP` string or use pure function tests only.  
**Exercise IDs:** use `py-<ch>-<ex>`  
**Status:** 🔴 Not started

---

## Ticket Template

When starting a new ticket, copy this into [ticket.md](./ticket.md):

```md
## Ticket

**Title:**
**Type:** `course` | `exercises` | `refactor` | `bug`
**Goal:** One sentence.

## Acceptance Criteria
- [ ] ...
- [ ] Smoke tests pass: `cd server && npm test`

## Notes
```
