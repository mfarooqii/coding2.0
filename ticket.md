# 🎫 Current Ticket

> **How to use this file:** Update this file at the start of every ticket. It's your contract with yourself.
> When smoke tests are green and all acceptance criteria are checked, you're done.
> Commit this file with your changes so reviewers see what was intended.

---

## Ticket

**Title:** _<!-- e.g. Add OIDC authentication exercise to Express course -->_

**Type:** `feature` | `bug` | `chore` | `exercise` _(pick one)_

**Goal:**
_<!-- One sentence: what problem does this ticket solve? -->_
_<!-- e.g. "Students have no hands-on OIDC exercise — add ex-5-1 covering Authorization Code flow" -->_

---

## Acceptance Criteria

_What does "done" look like? Be specific. These should be verifiable._

- [ ] ...
- [ ] ...
- [ ] ...

---

## Smoke Test Checklist

_Run after every meaningful change. All checks must be green before marking Done._

- [ ] `cd server && npm test` → all **N** smoke tests pass (no regressions)
- [ ] If an exercise was added/modified:
  - [ ] `ACCEPT` check passes — the solution passes all its own tests
  - [ ] `REJECT` check passes — a broken stub fails at least one test
  - [ ] UI smoke test dashboard shows green (open app → 🔥 Smoke Tests)
- [ ] If infrastructure was changed (`testRunner.js`, `MOCK_EXPRESS_SETUP`, etc.):
  - [ ] All pre-existing smoke tests still pass
  - [ ] New behavior is covered by at least one test case

---

## Edge Cases Considered

_List the weird inputs, race conditions, empty states, or boundary values you thought about._

- [ ] ...

---

## Approach / Notes

_Free-form. Debugging findings, design decisions, links to docs, sketches._

```
...
```

---

## Debugging Log

_If you hit a bug or unexpected behavior during this ticket, log it here._

| What happened | Root cause | Fix applied |
|---------------|-----------|-------------|
| | | |

---

## Status

`In Progress` | `Blocked` | `In Review` | `Done`

**Blocked by:** _<!-- fill in if blocked -->_

**Done when:** smoke tests green + acceptance criteria all checked ✅
