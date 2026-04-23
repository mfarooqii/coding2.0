'use strict';
const vm = require('vm');

/**
 * Run an exercise test suite.
 *
 * How it works:
 *  1. Create a sandboxed VM context with a mocked console.
 *  2. If the exercise has a `sandboxSetup` string (e.g. the MOCK_EXPRESS_SETUP
 *     from curriculum.js), run it first so mock globals like `require`, `__request`
 *     etc. are available inside the sandbox.
 *  3. Run the user's code inside the same context so it can register routes on
 *     the mock express app.
 *  4. For each test in `exercise.tests`, run the test's `code` snippet inside
 *     the same context. If the snippet throws, the test fails with that message;
 *     if it returns cleanly the test passes.
 *
 * This is the only correct way to validate Express exercises: the curriculum's
 * MOCK_EXPRESS_SETUP installs a fake `require('express')` and a `__request()`
 * helper that simulates HTTP calls against the in-memory route table – no real
 * TCP port needed, no hanging processes.
 */
async function runTests(exercise, userCode) {
  const output = [];

  // Shared console mock – log lines go into `output` array.
  const consoleMock = {
    log:   (...a) => output.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')),
    error: (...a) => output.push('[error] ' + a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')),
    warn:  (...a) => output.push('[warn] '  + a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')),
    info:  (...a) => output.push('[info] '  + a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')),
  };

  // The sandbox must NOT expose Node's `require` – the sandboxSetup injects its
  // own restricted `require` that only allows 'express'. This prevents students
  // from accidentally importing real modules and hanging the process.
  const sandbox = {
    console: consoleMock,
    // Standard JS globals safe to expose
    JSON, Math, Array, Object, String, Number, Boolean, RegExp, Date, Error,
    Symbol, Map, Set, WeakMap, WeakSet, Promise, Proxy, Reflect,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    Buffer,
    btoa: (s) => Buffer.from(String(s)).toString('base64'),
    atob: (s) => Buffer.from(String(s), 'base64').toString(),
    // Neutralise timers – we never want the sandbox to schedule real work
    setTimeout:  (fn) => { try { fn(); } catch (_) {} },
    setInterval: () => 0,
    clearTimeout:  () => {},
    clearInterval: () => {},
    // Safe process mock – exposes env and uptime for config/health exercises
    process: { env: {}, uptime: () => 0 },
  };

  const context = vm.createContext(sandbox);

  // ── Step 1: sandboxSetup (provides mock express + __request) ──────────────
  const setup = exercise.sandboxSetup || '';
  if (setup) {
    try {
      vm.runInContext(setup, context, { timeout: 3000, filename: 'sandboxSetup.js' });
    } catch (e) {
      return {
        passed: false,
        error: 'Sandbox setup failed: ' + e.message,
        testResults: [],
        output,
      };
    }
  }

  // ── Step 2: run student code ───────────────────────────────────────────────
  // Always run synchronously so top-level function/class declarations are hoisted
  // into the VM context and visible to test code. Async exercises still use async
  // IIFEs for their *test* snippets (Step 3), but student code itself must be
  // executed at top-level scope.
  try {
    vm.runInContext(userCode, context, { timeout: 5000, filename: 'student.js' });
  } catch (e) {
    return {
      passed: false,
      error: e.message,
      testResults: [{ description: 'Code execution', passed: false, message: e.message }],
      output,
    };
  }

  // ── Step 3: run each test case ─────────────────────────────────────────────
  const tests = exercise.tests || [];

  if (tests.length === 0) {
    // No tests defined – pass as long as code didn't crash.
    return { passed: true, testResults: [], output };
  }

  const testResults = [];
  for (const test of tests) {
    try {
      if (exercise.testMode === 'async') {
        await vm.runInContext(
          `(async function __test__() {\n${test.code}\n})()`,
          context,
          { timeout: 5000, filename: 'test.js' }
        );
      } else {
        // Wrap in IIFE so const/let in tests don't collide across runs
        vm.runInContext(
          `(function __test__() {\n${test.code}\n})()`,
          context,
          { timeout: 3000, filename: 'test.js' }
        );
      }
      testResults.push({ description: test.description, passed: true });
    } catch (e) {
      testResults.push({ description: test.description, passed: false, message: e.message });
    }
  }

  return {
    passed: testResults.every(r => r.passed),
    testResults,
    output,
  };
}

module.exports = { runTests };

