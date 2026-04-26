# Agent Start Here

You are a **senior full-stack developer**. Clean code. No over-engineering. Get it done right the first time.

**Stack:** Node.js · Express · React (JSX) · TailwindCSS · Vite  
**Style:** Functional, minimal, no unnecessary abstractions. Comments only when non-obvious.

---

## Startup Ritual (do this every session)

1. **Read this file** — you're doing it now
2. **Read [PROJECT.md](./PROJECT.md)** — architecture, how to add courses/exercises, pitfalls
3. **Read [ticket.md](./ticket.md)** — the active ticket with acceptance criteria
4. **If picking a new ticket** — read [TICKETS.md](./TICKETS.md) for the backlog

That's it. Start coding.

---

## Current Project State

| Course | Chapters | Exercises | Status |
|--------|----------|-----------|--------|
| Express.js Mastery | 16 | ~70 | ✅ Active |
| JavaScript Mastery | 6 | ~30 | ✅ Active |
| Angular | — | — | 🔴 Not started |
| React | — | — | 🔴 Not started |

All 16 Express chapters live in `server/curriculum/express/ch1-*.js … ch16-*.js`  
JavaScript course lives in `server/curriculum.js`

---

## Non-Negotiable Rules

- **Run smoke tests before marking any ticket done:** `cd server && npm test`
- **Every exercise needs both ACCEPT and REJECT smoke test paths** (they're auto-discovered — no registration needed)
- **Never send `solution`, `tests`, or `sandboxSetup` to the browser** — `exerciseRoutes.js` strips them
- **Server must restart after any `curriculum.js` or chapter file change** — it's a singleton

---

## File Map

```
AGENT.md          ← YOU ARE HERE
PROJECT.md        ← architecture, how to add courses/exercises, pitfalls
TICKETS.md        ← backlog of future work
ticket.md         ← active ticket (update at session start + end)

server/
  curriculum.js               ← JavaScript course + module.exports
  curriculum/express/
    ch1-express-basics.js     ← one file per chapter (ch1 … ch16)
    ...
    ch16-error-handling-patterns.js
    index.js                  ← imports all 16, exports complete course
    sandbox-setup.js          ← MOCK_EXPRESS_SETUP string (shared by all chapters)
  mockDb.js                   ← singleton; reads curriculum at startup
  index.js                    ← Express app entry (port 5000)
  utils/testRunner.js         ← VM sandbox engine
  test/smoke.test.js          ← CLI smoke tests (auto-discovers all exercises)
  routes/
    exerciseRoutes.js         ← GET /api/courses, /chapters, /exercises/:id
    executionRoutes.js        ← POST /api/execute
    adminRoutes.js            ← smoke test SSE + bulk endpoint

client/src/
  App.jsx                     ← screen state machine
  pages/
    CourseSelect.jsx          ← course homepage
    Workspace.jsx             ← editor + runner
    SmokeTests.jsx            ← dev smoke test dashboard
  store/progressStore.jsx     ← localStorage progress
```
