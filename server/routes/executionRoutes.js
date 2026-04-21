const express = require('express');
const vm = require('vm');
const router = express.Router();
const { getDb } = require('../mockDb');

async function runExercise(exercise, userCode) {
  const output = [];
  const consoleMock = {
    log:   (...a) => output.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')),
    error: (...a) => output.push('[error] ' + a.join(' ')),
    warn:  (...a) => output.push('[warn] '  + a.join(' ')),
    info:  (...a) => output.push('[info] '  + a.join(' ')),
  };

  const sandbox = {
    console: consoleMock,
    JSON, Math, Array, Object, String, Number, Boolean, RegExp, Date, Error,
    Symbol, Map, Set, WeakMap, WeakSet, Promise, Proxy, Reflect,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    btoa: (s) => Buffer.from(String(s)).toString('base64'),
    atob: (s) => Buffer.from(String(s), 'base64').toString(),
    setTimeout: (fn, ms) => { try { fn(); } catch(e) {} },
    clearTimeout: () => {},
    process: { env: {}, uptime: () => 0 },
  };

  vm.createContext(sandbox);

  const setup = exercise.sandboxSetup || '';
  const testResults = [];

  // Run sandbox setup (mock express etc.)
  if (setup) {
    try {
      vm.runInContext(setup, sandbox, { timeout: 2000 });
    } catch (e) {
      return { passed: false, error: 'Sandbox setup failed: ' + e.message, testResults: [], output: [] };
    }
  }

  // Run user code
  try {
    if (exercise.testMode === 'async') {
      const asyncCode = `(async function __userScope__() {\n${userCode}\n})()`;
      await vm.runInContext(asyncCode, sandbox, { timeout: 5000 });
    } else {
      vm.runInContext(userCode, sandbox, { timeout: 5000 });
    }
  } catch (e) {
    return {
      passed: false,
      error: e.message,
      testResults: [{ description: 'Code execution', passed: false, message: e.message }],
      output,
    };
  }

  // Run tests — each test wrapped in IIFE so const/let don't bleed between tests
  for (const test of (exercise.tests || [])) {
    try {
      if (exercise.testMode === 'async') {
        const asyncTest = `(async function __testScope__() {\n${test.code}\n})()`;
        await vm.runInContext(asyncTest, sandbox, { timeout: 3000 });
      } else {
        vm.runInContext(`(function() {\n${test.code}\n})()`, sandbox, { timeout: 3000 });
      }
      testResults.push({ description: test.description, passed: true });
    } catch (e) {
      testResults.push({ description: test.description, passed: false, message: e.message });
    }
  }

  return {
    passed: testResults.length > 0 && testResults.every(r => r.passed),
    testResults,
    output,
  };
}

// POST /api/execute
router.post('/', async (req, res) => {
  const { exerciseId, code } = req.body || {};
  if (!exerciseId || code === undefined) {
    return res.status(400).json({ error: 'exerciseId and code are required' });
  }

  const exercise = getDb().getExercise(exerciseId);
  if (!exercise) return res.status(404).json({ error: 'Exercise not found: ' + exerciseId });

  try {
    const result = await runExercise(exercise, code);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Execution error: ' + e.message });
  }
});

module.exports = router;
