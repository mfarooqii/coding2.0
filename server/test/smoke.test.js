'use strict';
/**
 * Smoke Test Suite — Exercise Validation
 *
 * PURPOSE
 * -------
 * Every exercise has two smoke tests:
 *
 *  1. ACCEPT  – the exercise's own `solution` must pass ALL test cases.
 *               If this fails, the test suite is too strict or the solution
 *               is wrong; either way the exercise is broken.
 *
 *  2. REJECT  – a clearly-wrong stub (empty implementations / no-op code)
 *               must fail at least one test case.
 *               If this passes, the tests are too lenient and a student
 *               could submit garbage and get credit.
 *
 * HOW TO RUN
 * ----------
 *   node server/test/smoke.test.js          (from repo root)
 *   npm test                                (from server/ directory)
 *
 * ADDING NEW EXERCISES
 * --------------------
 *  See EXERCISE_CHECKLIST.md at the repo root.
 *  Every exercise MUST pass both smoke tests before merging.
 */

const assert = require('assert');
const { runTests } = require('../utils/testRunner');
const { javascriptCourse, expressCourse } = require('../curriculum');

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Collect every exercise from both courses, flattening chapters. */
function collectExercises(course) {
  const out = [];
  for (const chapter of course.chapters) {
    for (const ex of chapter.exercises) {
      out.push({ ...ex, courseTitle: course.title, chapterTitle: chapter.title });
    }
  }
  return out;
}

/** Build a clearly-broken stub for any exercise.
 *
 *  Strategy:
 *  - If the exercise has a sandboxSetup (Express), replace all route handlers
 *    with empty callbacks that do nothing (no res.send / res.json).
 *  - For pure-JS exercises, replace function bodies with `return undefined;`
 *    and class bodies with stubs that throw "not implemented".
 *
 *  We do NOT use the exercise's own `initialCode` because some initial code
 *  already contains partial solutions (e.g. a working res.send stub).
 */
function buildBrokenStub(exercise) {
  if (exercise.sandboxSetup) {
    // Express exercise – register routes that intentionally return nothing
    return `
const express = require('express');
const app = express();
app.use(express.json());
// deliberately broken – no routes, no responses
app.listen(3000);
`;
  }

  // Pure-JS exercise – declare every identifier in the solution but return
  // undefined from every function so all assertions fail.
  // We scan the solution for `function X` and `const X = (...) =>` declarations
  // and emit broken stubs.
  const sol = exercise.solution || '';

  // Collect all top-level function / arrow-function names
  const funcNames = new Set();
  for (const m of sol.matchAll(/^(?:function|async function)\s+(\w+)/gm)) {
    funcNames.add(m[1]);
  }
  for (const m of sol.matchAll(/^(?:const|let|var)\s+(\w+)\s*=/gm)) {
    funcNames.add(m[1]);
  }
  // Also look for class declarations
  const classNames = new Set();
  for (const m of sol.matchAll(/^class\s+(\w+)/gm)) {
    classNames.add(m[1]);
  }

  const lines = [];

  for (const name of classNames) {
    // Stub class: constructor + all expected methods throw
    lines.push(`class ${name} {
  constructor(...args) { /* broken stub */ }
}`);
  }

  for (const name of funcNames) {
    if (classNames.has(name)) continue; // skip class names
    lines.push(`function ${name}(...args) { return undefined; }`);
  }

  // If we couldn't extract anything, fall back to a comment-only stub
  if (lines.length === 0) {
    lines.push('// broken stub – intentionally empty');
  }

  return lines.join('\n');
}

// ─── core runner ─────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures = [];

async function smokeTest(exercise) {
  const label = `[${exercise.id}] ${exercise.title}`;

  // ── 1. ACCEPT: solution must pass all tests ───────────────────────────────
  {
    const result = await runTests(exercise, exercise.solution || '');

    if (!result.passed) {
      const failedTests = (result.testResults || [])
        .filter(t => !t.passed)
        .map(t => `      ✗ ${t.description}: ${t.message}`)
        .join('\n');
      const msg = `ACCEPT smoke failed for ${label}\n` +
        (result.error ? `    Error: ${result.error}\n` : '') +
        (failedTests ? `    Failed tests:\n${failedTests}` : '');
      failures.push(msg);
      console.error(`  ✗ ACCEPT  ${label}`);
      failed++;
    } else {
      console.log(`  ✓ ACCEPT  ${label}`);
      passed++;
    }
  }

  // ── 2. REJECT: broken stub must fail at least one test ───────────────────
  {
    // Only run REJECT check when the exercise actually has tests defined.
    // Exercises with no tests array are skipped (they auto-pass in testRunner).
    if (!exercise.tests || exercise.tests.length === 0) {
      console.log(`  - REJECT  ${label} (no tests defined – skipped)`);
      return;
    }

    const brokenCode = buildBrokenStub(exercise);
    const result = await runTests(exercise, brokenCode);

    const someFailed = result.passed === false ||
      (result.testResults || []).some(t => !t.passed);

    if (!someFailed) {
      const msg = `REJECT smoke failed for ${label}\n` +
        `    Broken stub passed ALL tests – tests are too lenient!\n` +
        `    Stub used:\n${brokenCode.split('\n').map(l => '      ' + l).join('\n')}`;
      failures.push(msg);
      console.error(`  ✗ REJECT  ${label}`);
      failed++;
    } else {
      console.log(`  ✓ REJECT  ${label}`);
      passed++;
    }
  }
}

// ─── main ─────────────────────────────────────────────────────────────────────

(async () => {
  const allExercises = [
    ...collectExercises(javascriptCourse),
    ...collectExercises(expressCourse),
  ];

  console.log(`\n🔥 Smoke Tests — ${allExercises.length} exercises × 2 checks = ${allExercises.length * 2} total\n`);

  // Group output by course/chapter for readability
  let currentCourse = null;
  let currentChapter = null;

  for (const ex of allExercises) {
    if (ex.courseTitle !== currentCourse) {
      currentCourse = ex.courseTitle;
      console.log(`\n━━ Course: ${currentCourse} ━━`);
    }
    if (ex.chapterTitle !== currentChapter) {
      currentChapter = ex.chapterTitle;
      console.log(`  ── Chapter: ${currentChapter}`);
    }
    await smokeTest(ex);
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(60));
  console.log(`Results: ${passed} passed, ${failed} failed`);

  if (failures.length > 0) {
    console.error('\n🚨 FAILURES:\n');
    for (const f of failures) {
      console.error(f);
      console.error('');
    }
    process.exit(1);
  } else {
    console.log('\n✅ All smoke tests passed — every exercise is bulletproof!\n');
    process.exit(0);
  }
})();
