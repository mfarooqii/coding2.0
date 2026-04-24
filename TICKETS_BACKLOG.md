# 🎫 Tickets Backlog

> **⚠️ Read [`AGENT_START_HERE.md`](./AGENT_START_HERE.md) before picking up any ticket.**
> That file explains the full protocol: what to read, how to mark work, and the non-negotiable rules.

> **Before touching a ticket:** Also read [`CODEBASE_GUIDE.md`](./CODEBASE_GUIDE.md) — full architecture,
> how to add courses/exercises, validation rules, the VM sandbox, and the 10 most common pitfalls.

---

## 🔖 How to Use This File

### When you PICK UP a ticket:
1. Change the ticket's `**Status:**` line to `🔄 In Progress (Session N)`
2. Copy the ticket's acceptance criteria into [`ticket.md`](./ticket.md)
3. Add a session entry to [`AGENT_TASKS.md`](./AGENT_TASKS.md) with `🔄 IN PROGRESS`
4. Start coding — follow the steps exactly as listed in the ticket

### When you COMPLETE a ticket:
1. Change the ticket's `**Status:**` line to `✅ Done (Session N)`
2. Check off all items in the ticket's "Done When" list: `- [x]`
3. Update [`AGENT_TASKS.md`](./AGENT_TASKS.md) session entry to `✅ COMPLETE`
4. Update [`EXERCISE_CHECKLIST.md`](./EXERCISE_CHECKLIST.md) coverage table with new exercises
5. Update `AGENT_START_HERE.md §4` (Current State Snapshot)
6. Run `cd server && npm test` — must be green ✅

### When you UPDATE a ticket (scope changes, new info):
- Edit the ticket in this file directly — keep it accurate
- Note what changed and why in [`AGENT_TASKS.md`](./AGENT_TASKS.md)

---

## Ticket Status Summary

| Ticket | Status | Next action |
|--------|--------|------------|
| T1 — Complete Express.js | 🔶 Open (Ch1–Ch10 exist, gaps remain) | Start with ex-11-1 SAML |
| T2 — Complete JavaScript | 🔄 In Progress (Session 6) | Add Ch7 Modules (js-7-1 to js-7-4) |
| T3 — Angular Course | 🔴 Not started | Start after T2 is done |

---

## Ticket 1 — Complete the Express.js Course

**Status:** 🔶 In Progress (Ch1–Ch15 exist, Ch16 being added)
**Type:** `exercises + content`
**Pre-read:** [CODEBASE_GUIDE.md §4–§6](./CODEBASE_GUIDE.md) + [EXPRESS_COURSE_PLAN.md](./EXPRESS_COURSE_PLAN.md)

### Goal
Round out the Express.js course to full senior-level coverage. Currently 15 chapters with ~90 exercises. The gaps are in REST API depth, SAML, testing, real-time, and database integration patterns. Ch16 (Error Handling & Logging) is being added.

### Current State (what exists)

| Chapter | ID | Exercises | Title |
|---------|----|-----------|-------|
| Ch1 | express-ch1* | ex-1-1 to ex-1-4 | Express Basics & Routing |
| Ch2 | express-ch2* | ex-2-1 to ex-2-3 | Middleware |
| Ch3 | express-ch3* | ex-3-1 to ex-3-2 | REST API Design |
| Ch4 | express-ch4* | ex-4-1 to ex-4-2 | Authentication with JWT |
| Ch5 | express-ch5* | ex-5-1 to ex-5-6 | Authentication & Security |
| Ch6 | express-ch6* | ex-6-1 to ex-6-5 | API Design Excellence |
| Ch7 | express-ch7* | ex-7-1 to ex-7-5 | Production Patterns |
| Ch8 | express-ch8 | ex-8-1 to ex-8-4 | Node.js Internals |
| Ch9 | express-ch9 | ex-9-1 to ex-9-3 | Architecture Patterns |
| Ch10 | express-ch10 | ex-10-1 to ex-10-3 | OIDC Fundamentals |
| Ch11 | express-ch11 | ex-11-1 to ex-11-3 | SAML Basics |
| Ch12 | express-ch12 | ex-12-1 to ex-12-4 | Testing Express APIs |
| Ch13 | express-ch13 | ex-13-1 to ex-13-3 | Real-Time with SSE & WebSockets |
| Ch14 | express-ch14 | ex-14-1 to ex-14-6 | Advanced Middleware Patterns |
| Ch15 | express-ch15 | ex-15-1 to ex-15-6 | Security Patterns |
| Ch16 | express-ch16 | ex-16-1 to ex-16-6 | Error Handling & Logging Patterns |
| Ch11 | express-ch11 | ex-11-1 to ex-11-3 | SAML Basics |
| Ch12 | express-ch12 | ex-12-1 to ex-12-4 | Testing Express APIs |
| Ch13 | express-ch13 | ex-13-1 to ex-13-3 | Real-Time with SSE & WebSockets |
| Ch14 | express-ch14 | ex-14-1 to ex-14-6 | Advanced Middleware Patterns |
| Ch15 | express-ch15 | ex-15-1 to ex-15-6 | Security Patterns |
| Ch16 | express-ch16 | ex-16-1 to ex-16-6 | Error Handling & Logging Patterns |

### What's Missing

**Ch3 is thin (2 exercises) — needs REST/CRUD depth:**
- **DONE** `ex-3-3`: Nested resources (`GET /users/:userId/posts`)
- **DONE** `ex-3-4`: Bulk operations (`POST /users/bulk`, `DELETE /users/bulk`)

**DONE: Ch11 — SAML Basics** (required by original course brief)
- `ex-11-1`: SAML assertion structure — parse a mock SAML XML response, extract NameID
- `ex-11-2`: SP-initiated flow — build the redirect URL with SAMLRequest param (base64 deflate)
- `ex-11-3`: SAML vs OIDC — implement both auth strategies on the same `/login` route, switchable via query param

**DONE: Ch12 — Testing Express APIs**
- `ex-12-1`: Unit testing a route handler — test handler functions in isolation with mock req/res
- `ex-12-2`: Integration testing — mount a router against mock supertest-style helper, assert response shape
- `ex-12-3`: Testing async middleware chains — mock next(), verify error propagation
- `ex-12-4`: Mocking external services — stub a database call, test controller without side effects

**DONE: Ch13 — Real-Time with SSE & WebSockets**
- `ex-13-1`: Server-Sent Events — implement `/events` endpoint using `res.write()` + `text/event-stream`
- `ex-13-2`: WebSocket handshake — implement the upgrade logic manually (no library), return 101
- `ex-13-3`: Broadcast pattern — manage a connected clients registry, push event to all

**DONE: Ch14 — Advanced Middleware Patterns**
- `ex-14-1`: Response caching middleware
- `ex-14-2`: Schema-based input validation middleware
- `ex-14-3`: Request deduplication middleware
- `ex-14-4`: Conditional middleware factory
- `ex-14-5`: Middleware composition (pipeline factory)
- `ex-14-6`: Circuit breaker middleware

**DONE: Ch15 — Security Patterns**
- `ex-15-1`: CORS Configuration Middleware
- `ex-15-2`: Helmet-Style Security Headers
- `ex-15-3`: Rate Limiting Middleware
- `ex-15-4`: Input Sanitization Middleware
- `ex-15-5`: Content Security Policy Middleware
- `ex-15-6`: Secure Cookie Configuration

**DONE: Ch16 — Error Handling & Logging Patterns** (NEW)
- `ex-16-1`: Custom Error Classes
- `ex-16-2`: Async Error Handler Middleware
- `ex-16-3`: Centralized Request Logger
- `ex-16-4`: Request ID Tracking Middleware
- `ex-16-5`: Error Monitoring & Reporting
- `ex-16-6`: Graceful Shutdown Handler

### How to Implement

1. **Read** `CODEBASE_GUIDE.md §4` for chapter/exercise object schema
2. **Read** `CODEBASE_GUIDE.md §5` for test writing patterns (sync/async decision tree)
3. **Add exercises** to `server/curriculum.js` in the correct chapter's `exercises[]` array
   - For SAML/Testing/Real-Time/DB: add new chapter objects to `expressCourse.chapters[]`
4. **Write solution** that passes all tests first — test your solution logic mentally before writing tests
5. **Write tests** — minimum: 1 happy path + 1 error/edge case per exercise
   - Ch11 SAML exercises: pure sync, no Express (`testMode: 'sync'`, no `sandboxSetup`)
   - Ch12 Testing exercises: pure sync, test runner concepts
   - Ch13 SSE/WS exercises: `testMode: 'sync'`, use `sandboxSetup: MOCK_EXPRESS_SETUP`
   - Ch14 DB exercises: pure sync, no Express
6. **Restart server** after every batch of changes
7. **Run** `cd server && npm test` — all smoke tests must pass
8. **Update** `ticket.md` with exercise IDs and smoke test status

### Validation Rules

- All exercises with `asyncHandler` → `testMode: 'async'` + `await __requestAsync(...)`
- All pure-JS exercises (SAML parsing, DB patterns) → `testMode: 'sync'`, no `sandboxSetup`
- Express route exercises → `sandboxSetup: MOCK_EXPRESS_SETUP`
- SAML exercises: use `btoa`/`atob` (available in sandbox) — no `crypto.subtle` or `zlib`
- DB exercises: implement in-memory data structures — no real DB

### Smoke Test Checklist

- [ ] `cd server && npm test` → all smoke tests pass
- [ ] ACCEPT: `exercise.solution` passes all its own tests
- [ ] REJECT: broken stub (empty functions / empty Express app) fails at least one test
- [ ] No `testMode: 'async'` exercises using `__request` (must use `__requestAsync`)
- [ ] No exercises relying on `crypto`, `zlib`, `fs`, or `net`

### Done When

- [ ] All missing exercises added to `curriculum.js`
- [ ] All smoke tests green
- [ ] Course title/description reflects complete chapter list
- [ ] `ticket.md` updated with final status

---

## Ticket 2 — Complete the JavaScript Course

**Status:** 🔶 Partially done (6 chapters, 25 exercises)
**Type:** `exercises + content`
**Pre-read:** [CODEBASE_GUIDE.md §4–§6](./CODEBASE_GUIDE.md) — focus on pure JS exercise patterns (no `sandboxSetup`)

### Goal
Expand the JavaScript course to full senior-developer coverage. Currently covers the essentials through Ch6. Missing are modern module patterns, regex, design patterns, testing concepts, performance, and Node.js-specific JS.

### Current State (what exists)

| Chapter | ID | Exercises | Title |
|---------|----|-----------|-------|
| Ch1 | js-ch-1 | js-1-1 to js-1-3 | Variables, Types & Scope |
| Ch2 | js-ch-2 | js-2-1 to js-2-4 | Functions & Closures |
| Ch3 | js-ch-3 | js-3-1 to js-3-3 | Arrays, Objects & Functional Patterns |
| Ch4 | js-ch-4 | js-4-1 to js-4-3 | Async JavaScript |
| Ch5 | js-ch-5 | js-5-1 to js-5-2 | Classes, OOP & Modern Patterns |
| Ch6 | js-ch-6 | js-6-1 to js-6-4 | Error Handling & Debugging |

### What's Missing

**Ch7 — Modules & the Node.js Module System**
- `js-7-1`: CommonJS require/exports — write a module that exports multiple named functions; import and use them
- `js-7-2`: ES Module simulation — implement a `createModule(factory)` that returns a frozen exports object (module pattern)
- `js-7-3`: Circular dependency guard — implement a `safeRequire(cache, name, factory)` that detects and breaks circular deps
- `js-7-4`: Plugin architecture — build a `PluginSystem` with `register(name, fn)` and `run(name, ...args)`

**Ch8 — Regular Expressions**
- `js-8-1`: Pattern matching — match emails, URLs, phone numbers using regex; return all matches
- `js-8-2`: Capture groups & replace — parse `YYYY-MM-DD` date string → `{year, month, day}` using named groups
- `js-8-3`: Lookahead/lookbehind — validate a password: 8+ chars, one uppercase, one digit, one special char
- `js-8-4`: Regex-based template engine — implement `render(template, vars)` that replaces `{{key}}` tokens

**Ch9 — Design Patterns**
- `js-9-1`: Observer pattern — implement `EventEmitter` with `on(event, fn)`, `off(event, fn)`, `emit(event, ...args)`
- `js-9-2`: Factory pattern — `UserFactory.create(role)` returns different user objects based on role (admin/guest/editor)
- `js-9-3`: Strategy pattern — `Sorter` class accepts a strategy function; swap strategies at runtime
- `js-9-4`: Decorator pattern — `withLogging(fn)` and `withRetry(fn, maxRetries)` function wrappers
- `js-9-5`: Proxy pattern — `createReadOnly(obj)` using `Proxy` that throws on set

**Ch10 — Performance & Profiling Mindset**
- `js-10-1`: Memoization — implement `memoize(fn)` with Map-based cache; verify cache hits
- `js-10-2`: Lazy evaluation — implement `lazy(fn)` — computes value on first access, caches forever (thunk pattern)
- `js-10-3`: Debounce & throttle — implement both; verify they limit call frequency in sync tests
- `js-10-4`: Object pooling — implement `Pool` with `acquire()` and `release()`; reuse objects instead of creating new ones

**Ch11 — Thinking Like a Senior Dev (Debugging & Code Archaeology)**
- `js-11-1`: Reading stack traces — given a broken call chain, fix the bug that causes the deepest frame error
- `js-11-2`: Defensive programming — add input guards to a function; throw typed errors for each bad input type
- `js-11-3`: Code smell refactor — take a "working but terrible" function and refactor it (tests verify behavior is preserved)
- `js-11-4`: The debugging mindset — given a function with a subtle off-by-one bug, find and fix it using test-driven discovery

### How to Implement

1. **Read** `CODEBASE_GUIDE.md §5` — pure JS exercises use `testMode: 'sync'`, no `sandboxSetup`
2. **All exercises** are pure JavaScript — no Express, no `sandboxSetup` required
3. **Add** each chapter object to `javascriptCourse.chapters[]` in `curriculum.js`
4. **Exercise IDs**: `js-7-1`, `js-7-2`, etc.
5. **Write tests**: every test must throw with a descriptive message on failure
   - Functions are called by name from test code (they're in the same VM context)
   - Prefer checking exact values: `if (result !== 42) throw new Error('expected 42, got: ' + result)`
6. **After each chapter**: restart server + run `npm test`

### Validation Rules

- All JS exercises: `testMode: 'sync'`, no `sandboxSetup` (no Express mock needed)
- Tests must call the student's exported/declared functions directly — no `__request`
- Regex exercises: use `RegExp` constructor or regex literals — both work in sandbox
- `Proxy` is available in sandbox globals — Proxy-based exercises work

### Sandbox Availability Check (before writing an exercise)

| Feature | Available in sandbox? |
|---------|----------------------|
| `Map`, `Set`, `WeakMap`, `WeakSet` | ✅ |
| `Proxy`, `Reflect` | ✅ |
| `Symbol`, `Symbol.iterator` | ✅ |
| `RegExp` | ✅ |
| `Promise`, `async/await` | ✅ |
| `class`, `extends` | ✅ |
| `crypto` | ❌ use `btoa`/`atob` instead |
| `fs`, `path`, `require` | ❌ not available |

### Smoke Test Checklist

- [ ] `cd server && npm test` → all smoke tests pass
- [ ] ACCEPT: solution passes all tests
- [ ] REJECT: empty/stub implementation fails at least one test
- [ ] No test relies on timing, random values, or `Date.now()`

### Done When

- [ ] Ch7–Ch11 added (21 exercises)
- [ ] Total JS exercises: 46
- [ ] All smoke tests green
- [ ] `javascriptCourse` `description` updated to reflect senior-level scope
- [ ] `ticket.md` updated

---

## Ticket 3 — Add the Angular Course (New Course)

**Status:** 🔴 Not started
**Type:** `new course`
**Pre-read:** [CODEBASE_GUIDE.md §4 "How to Add a New Course"](./CODEBASE_GUIDE.md) — ALL 7 steps, no shortcuts. Then read §5 and §7.

### Goal
Add a complete Angular course — from TypeScript fundamentals to senior-level Angular patterns. The course ends with the student able to build, test, and architect production Angular applications. Covers all core concepts, OIDC/OAuth integration, state management, and performance.

### Course Object Scaffold

```javascript
const angularCourse = {
  id: 'angular',
  title: 'Angular Mastery',
  description: 'Go from zero to senior Angular developer. Master TypeScript, components, services, state management, OIDC auth, and production architecture patterns.',
  icon: '🔴',
  color: 'from-red-500 to-pink-600',
  chapters: [ /* ... */ ]
};
```

### Chapter & Exercise Plan

**Ch1 — TypeScript Foundations** (pure TS, no Angular)
- `ng-1-1`: Types & interfaces — define `User` and `Product` interfaces; write a typed function
- `ng-1-2`: Generics — implement `Repository<T>` with `findById(id): T`, `save(item: T): void`
- `ng-1-3`: Union types & type guards — `function processInput(val: string | number | boolean)` with type narrowing
- `ng-1-4`: Decorators (manual) — implement `@readonly` and `@log` class method decorators from scratch
- `ng-1-5`: Utility types — `Partial<T>`, `Readonly<T>`, `Pick<T, K>`, `Omit<T, K>` — implement them manually

**Ch2 — Angular Mental Model (Concepts in Pure JS)**

> Angular uses a browser DOM and compiler. We can't run real Angular in the VM sandbox.
> These exercises teach the Angular mental model through pure TypeScript/JavaScript equivalents.
> Students learn the concepts that Angular implements under the hood.

- `ng-2-1`: Component as a class — implement a `Component` class with `template`, `props`, and `render()` that returns HTML string
- `ng-2-2`: Dependency injection — implement a simple DI container: `Container.register(token, factory)` + `Container.get(token)`
- `ng-2-3`: Change detection — implement a `ChangeDetector` that diffs two state objects and returns changed keys
- `ng-2-4`: Lifecycle hooks — implement `LifecycleComponent` with `ngOnInit`, `ngOnChanges`, `ngOnDestroy` called in order

**Ch3 — Template Mechanics**
- `ng-3-1`: Template expressions — implement `evaluate(template, context)` that evaluates `{{ expr }}` within a context object
- `ng-3-2`: Structural directives — implement `*ngIf` and `*ngFor` equivalents as functions: `renderIf(cond, fn)`, `renderFor(arr, fn)`
- `ng-3-3`: Attribute directives — implement `applyDirective(element, directive)` that mutates a mock DOM element object
- `ng-3-4`: Pipe concept — implement `pipe(value, ...fns)` and build `uppercase`, `truncate(n)`, `currency(symbol)` pipes

**Ch4 — Services & Dependency Injection**
- `ng-4-1`: Injectable service — implement a `UserService` class with `getAll()`, `getById(id)`, `create(data)` using an in-memory store
- `ng-4-2`: Service scope — implement `providedIn: 'root'` vs `providedIn: 'component'` semantics using the DI container from Ch2
- `ng-4-3`: HttpClient mock — implement a `MockHttpClient` with `get(url)`, `post(url, body)` returning Promises
- `ng-4-4`: Interceptor chain — implement `applyInterceptors(request, interceptors)` — each interceptor can modify request/response

**Ch5 — Reactive Patterns with RxJS Concepts**

> Real RxJS isn't available in the sandbox. Exercises implement the concepts manually.

- `ng-5-1`: Observable — implement `Observable` with `subscribe({next, error, complete})` and synchronous emission
- `ng-5-2`: Operators — implement `map(fn)`, `filter(fn)`, `take(n)` as chainable operator functions
- `ng-5-3`: Subject — implement `Subject` that extends Observable and can `next()` new values to all subscribers
- `ng-5-4`: BehaviorSubject — extend Subject with `getValue()` and replays the last value to new subscribers
- `ng-5-5`: switchMap equivalent — implement `flatMapLatest(source, project)` — cancels previous inner observable on new emission

**Ch6 — Forms**
- `ng-6-1`: Template-driven form model — implement `FormModel` that tracks values, dirty state, and touched state
- `ng-6-2`: Reactive form group — implement `FormGroup` with `controls`, `value` getter, `valid` getter based on validators
- `ng-6-3`: Validators — implement `Validators.required`, `Validators.minLength(n)`, `Validators.email`, `Validators.compose(...)`
- `ng-6-4`: Async validators — implement `AsyncValidator` that calls a mock API to check username uniqueness

**Ch7 — Routing**
- `ng-7-1`: Router implementation — implement a simple `Router` with `navigate(path)`, route matching (params + wildcards)
- `ng-7-2`: Route guards — implement `canActivate(guard, route)` — guard returns `true/false/Promise<bool>`
- `ng-7-3`: Lazy loading — implement `lazyRoute(path, loader)` where `loader` is a function that returns a component factory
- `ng-7-4`: Route resolver — implement `resolve(route)` that pre-fetches data before navigation

**Ch8 — State Management**
- `ng-8-1`: Simple store — implement `Store<S>` with `getState()`, `dispatch(action)`, `subscribe(fn)`, `select(selector)`
- `ng-8-2`: Reducer pattern — implement `combineReducers({users, products})` — each sub-reducer handles its slice
- `ng-8-3`: Selectors & memoization — implement `createSelector(inputSelector, projector)` with memoization
- `ng-8-4`: Effects pattern — implement `Effect` that listens for dispatched actions and triggers async side effects

**Ch9 — Auth with OIDC in Angular**
- `ng-9-1`: Auth state service — implement `AuthStateService` with `user$`, `isAuthenticated$`, `login()`, `logout()`
- `ng-9-2`: OIDC token storage — store/retrieve/clear tokens with `access_token`, `id_token`, `expires_at` — handle expiry
- `ng-9-3`: Auth HTTP interceptor — implement interceptor that adds `Authorization: Bearer <token>` header to all requests
- `ng-9-4`: Silent token refresh — implement `silentRefresh()` that checks expiry and exchanges refresh token before it expires
- `ng-9-5`: Auth guard — implement route guard that checks `isAuthenticated`, redirects to `/login` with `returnUrl` param

**Ch10 — Production Patterns & Architecture**
- `ng-10-1`: Barrel exports — implement an `index.ts` barrel that re-exports from multiple files; verify import resolution
- `ng-10-2`: Feature module architecture — implement module boundary enforcement: `FeatureModule.forRoot()` and `forChild()`
- `ng-10-3`: Performance: OnPush detection — implement `shouldUpdate(prev, curr)` using reference equality (not deep equal)
- `ng-10-4`: Error boundary — implement `GlobalErrorHandler` that catches unhandled errors and routes to error display
- `ng-10-5`: The Senior Mindset — given a bloated component, extract logic into a service, a store action, and a dumb component

### Exercise ID Convention

Angular exercises use `ng-{chapter}-{order}`: `ng-1-1`, `ng-5-3`, `ng-10-2`

### Sandbox Strategy

Angular itself can't run in the VM sandbox (no DOM, no Zone.js, no compiler). **All exercises teach Angular concepts through pure TypeScript/JavaScript implementations** — students implement what Angular does under the hood. This gives deeper understanding than just using Angular's API.

- `testMode: 'sync'` for most exercises (Classes, Interfaces, synchronous patterns)
- `testMode: 'async'` for Ch6 async validators, Ch4 HttpClient mock, Ch9 auth exercises
- **No `sandboxSetup`** — all exercises are pure JS/TS class-based
- TypeScript syntax: class, interface, generics all work as plain JS in the sandbox

### Files to Update (all 7 steps from CODEBASE_GUIDE.md §4)

1. `server/curriculum.js` — add `angularCourse` + update `module.exports`
2. `server/mockDb.js` — import + add to `this._courses`
3. `server/routes/adminRoutes.js` — import + add to `allExercises` in **both** handlers
4. `server/test/smoke.test.js` — import + add to `allExercises`
5. Restart server
6. `curl http://localhost:5000/api/courses` — verify Angular card appears
7. Open browser — verify card renders with correct icon/color/count

### Validation Rules

- Pure TypeScript/class exercises: `testMode: 'sync'`, no `sandboxSetup`
- Async exercises (HttpClient, async validators, auth): `testMode: 'async'`
- Generics syntax: `function identity<T>(x: T): T` — use as `identity<number>(5)` — works in VM sandbox as JS
- No real DOM access — mock element objects are plain JS `{ tagName, attrs, style, classList }` objects
- No real `fetch` — use mock HttpClient pattern

### Smoke Test Checklist

- [ ] `cd server && npm test` → all smoke tests pass (existing + new Angular exercises)
- [ ] ACCEPT: each `solution` passes all its own tests
- [ ] REJECT: stub (empty class / no-op methods) fails at least one test per exercise
- [ ] Ch1 TypeScript exercises: test that correct types/interfaces are used (check `instanceof`, constructor names)
- [ ] RxJS concept exercises: test that Observable emits correct sequence, Subject multicasts, BehaviorSubject replays

### Done When

- [ ] All 10 chapters added (43 exercises)
- [ ] All smoke tests green (existing 74 + new 86 = 160 checks)
- [ ] Angular course card appears on homepage with correct chapter/exercise count
- [ ] `ticket.md` updated with final status and smoke test numbers

---

## Ticket Execution Order

```
Ticket 1 (Express completion) → Ticket 2 (JS completion) → Ticket 3 (Angular)
```

**Why this order:**
- Ticket 1 completes the primary course that's already in progress — closes open loops
- Ticket 2 expands the existing JS course — same infrastructure, low risk
- Ticket 3 is the most complex (new course, new sandbox strategy) — do it last when the system is battle-tested

Each ticket should be treated as its own work session. Update `ticket.md` at the start of each session.

---

## 📝 Keeping This File Accurate

This file must stay accurate. When you work on a ticket:
- **Mark it started** — change Status to `🔄 In Progress (Session N)` when you pick it up
- **Check off done items** — update `- [ ]` to `- [x]` in "Done When" as you complete each step
- **Mark it done** — change Status to `✅ Done (Session N)` when all checks pass
- **Add new tickets** — if a new piece of work is identified during a session, add it here before starting

---

*Last updated: Session 6 — Chapter 15 Security Patterns added with 6 exercises, 159 smoke tests pass*
