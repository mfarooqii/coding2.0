# 🤖 AGENT START HERE
### Read this file first. Every session. No exceptions.

This is the master onboarding document for AI agents working on this codebase.
It tells you what to read, in what order, what to update, and how to correctly
mark work so the next agent picks up exactly where you left off.

---

## 1. Reading Order — Do This Before Writing a Single Line of Code

Read these files **in this exact order** at the start of every session:

| Step | File | What you'll learn | Time estimate |
|------|------|-------------------|--------------|
| 1 | **This file** (`AGENT_START_HERE.md`) | Full protocol, rules, file map | 3 min |
| 2 | [`AGENT_TASKS.md`](./AGENT_TASKS.md) | Current ticket, session history, decisions made, what's next | 5 min |
| 3 | [`ticket.md`](./ticket.md) | Active ticket details, acceptance criteria, smoke test status | 2 min |
| 4 | [`CODEBASE_GUIDE.md`](./CODEBASE_GUIDE.md) | Full architecture, how to add courses/exercises, validation rules, pitfalls | 15 min |
| 5 | [`TICKETS_BACKLOG.md`](./TICKETS_BACKLOG.md) | Only if picking up a new ticket — planned tickets with full specs | 5 min |
| 6 | [`EXERCISE_CHECKLIST.md`](./EXERCISE_CHECKLIST.md) | Only if adding exercises — rules, checklist, current coverage | 3 min |
| 7 | [`EXPRESS_COURSE_PLAN.md`](./EXPRESS_COURSE_PLAN.md) | Only if working on Express.js course content — full chapter plan | as needed |

> **Rule:** Never skip step 4 (`CODEBASE_GUIDE.md`). It contains the exact pitfalls that will waste
> hours if you don't read them. Especially the `asyncHandler` + `testMode: 'async'` pitfall.

---

## 2. File Map — What Every File Does

```
📁 repo root
├── AGENT_START_HERE.md      ← YOU ARE HERE — master agent guide
├── AGENT_TASKS.md           ← session log + current state of all tasks
├── ticket.md                ← current active ticket (update at session start + end)
├── TICKETS_BACKLOG.md       ← planned tickets (T1 Express, T2 JS, T3 Angular)
├── CODEBASE_GUIDE.md        ← full technical reference (architecture, add course/exercise, pitfalls)
├── EXERCISE_CHECKLIST.md    ← rules + checklist for adding exercises safely
├── EXPRESS_COURSE_PLAN.md   ← full 10-part Express.js course design doc
├── VALIDATION_SOLUTION.md   ← notes on the validation approach (historical)
│
📁 server/
├── curriculum.js            ← ALL exercise data, MOCK_EXPRESS_SETUP, course objects
├── mockDb.js                ← reads curriculum.js at startup, exposes query methods
├── index.js                 ← Express app entry point (port 5000)
├── utils/testRunner.js      ← VM sandbox engine — runs student code + tests
├── test/smoke.test.js       ← CLI smoke test suite (auto-discovers all exercises)
├── routes/
│   ├── exerciseRoutes.js    ← GET /api/courses, /chapters, /exercises/:id
│   ├── executionRoutes.js   ← POST /api/execute
│   └── adminRoutes.js       ← GET /api/admin/smoke-tests/stream (SSE) + POST
│
📁 client/src/
├── App.jsx                  ← screen state machine (courses / workspace / smoke-tests)
├── pages/
│   ├── CourseSelect.jsx     ← homepage — fetches + renders course cards
│   ├── Workspace.jsx        ← exercise editor — sidebar, Monaco editor, test results
│   └── SmokeTests.jsx       ← smoke test dashboard (SSE streaming)
└── store/
    └── progressStore.jsx    ← localStorage-based progress (markComplete, markAllComplete, etc.)
```

---

## 3. How to Mark Work — The Protocol Every Agent Must Follow

This is how we avoid duplicate work, lost context, and broken sessions.

### When you START a ticket:

1. Open [`AGENT_TASKS.md`](./AGENT_TASKS.md)
2. Add a new session entry at the bottom:
   ```
   ## 🔄 Session N — [Brief title] (IN PROGRESS)
   **Started:** [date/context]
   **Ticket:** [ticket name from TICKETS_BACKLOG.md or ticket.md]
   **Goal:** [one sentence]
   ```
3. Open [`ticket.md`](./ticket.md) and update it with:
   - The ticket title and goal
   - Status: `In Progress 🔄`
   - Acceptance criteria
   - Smoke test checklist (unchecked)
4. In [`TICKETS_BACKLOG.md`](./TICKETS_BACKLOG.md), change the ticket's Status line from e.g. `🔴 Not started` to `🔄 In Progress (Session N)`

### When you COMPLETE a task within a ticket:

1. In [`ticket.md`](./ticket.md), check off the completed acceptance criterion: `- [x]`
2. In [`AGENT_TASKS.md`](./AGENT_TASKS.md), add the completed item to your session's "Completed" list

### When you FINISH a ticket completely:

1. In [`ticket.md`](./ticket.md):
   - Change Status to `Done ✅`
   - Check off all smoke test checklist items
2. In [`AGENT_TASKS.md`](./AGENT_TASKS.md):
   - Change session header from `🔄 IN PROGRESS` to `✅ COMPLETE`
   - Fill in "Bugs fixed", "Decisions made", "Next session" sections
3. In [`TICKETS_BACKLOG.md`](./TICKETS_BACKLOG.md):
   - Change ticket Status to `✅ Done (Session N)`
4. In [`EXERCISE_CHECKLIST.md`](./EXERCISE_CHECKLIST.md):
   - If exercises were added, update the "Current exercise coverage" table at the bottom
5. Run final smoke tests: `cd server && npm test` — all must be green before marking done

### When you UPDATE the codebase:

If you discover something that should be in the docs (new pitfall, new pattern, corrected info):
- Update the relevant MD file immediately — don't defer it
- `CODEBASE_GUIDE.md` — for architectural facts, pitfalls, patterns
- `EXERCISE_CHECKLIST.md` — for exercise-adding rules and coverage table
- `AGENT_TASKS.md` — for session decisions and notes
- Keep MDs accurate. A stale doc is worse than no doc.

---

## 4. Current State Snapshot

> This section is updated at the end of each session. If it's stale, check `AGENT_TASKS.md`.

| Item | Status |
|------|--------|
| JavaScript Mastery course | 🔶 Partial — 6 chapters, 25 exercises |
| Express.js Mastery course | 🔶 Partial — 10 chapters, ~37 exercises |
| Angular course | 🔴 Not started |
| Smoke tests | ✅ 112/112 passing (last verified: Session 4) |
| Unblock All feature | ✅ Done (Session 5) |

### Planned work (from `TICKETS_BACKLOG.md`):

| Ticket | Status | Summary |
|--------|--------|---------|
| **T1 — Complete Express.js** | 🔶 In Progress | Add Ch11 SAML, Ch12 Testing, Ch13 Real-Time, Ch14 DB Patterns |
| **T2 — Complete JavaScript** | 🔴 Not started | Add Ch7–Ch11 (Modules, Regex, Design Patterns, Performance, Senior Mindset) |
| **T3 — Angular Course** | 🔴 Not started | Brand new course, 10 chapters, 43 exercises |

---

## 5. Development Commands

```bash
# Start the API server (port 5000):
cd server && node index.js

# Start the React dev server (port 3000):
cd client && npm start

# Run all smoke tests (REQUIRED before marking any ticket done):
cd server && npm test

# Verify API is alive:
curl -s http://localhost:5000/api/courses | python3 -m json.tool

# Kill server on port 5000 (needed after curriculum.js changes):
kill $(lsof -ti:5000)
```

> **Critical:** Restart the server after every change to `curriculum.js`.
> The mockDb is a singleton built at startup — it will NOT reflect changes until restarted.

---

## 6. The Non-Negotiable Rules

These are the rules that if violated will cause bugs, failed smoke tests, or broken exercises.
They are documented in full in `CODEBASE_GUIDE.md §9` but summarized here:

1. **Restart server** after changing `curriculum.js` — always
2. **`asyncHandler` exercises** must use `testMode: 'async'` and `await __requestAsync(...)` — never sync
3. **Exercise IDs are globally unique** — check both courses before adding a new ID
4. **Every exercise needs at least 2 tests** — happy path + error/edge case
5. **All tests must fail with a broken stub** — if the REJECT check fails, your tests are too lenient
6. **No `crypto`, `fs`, `zlib`, or real `require`** in sandbox — use `btoa`/`atob`, mock bcrypt, mock jwt
7. **Run smoke tests before calling a ticket done** — `cd server && npm test`
8. **Update the MDs** — don't leave docs stale. Update as you go, not at the end

---

## 7. Updating This File

If anything in this file becomes inaccurate (new files added, architecture changes, new rules discovered):
- Update the section that's wrong
- Update the "Current State Snapshot" (Section 4) at the end of each session
- Keep the reading order in Section 1 correct — it's the first thing every agent sees

---

*This file was created in Session 5. Update Section 4 at the end of each session.*
