'use strict';
/**
 * Admin Routes — Dev / CI tooling endpoints.
 *
 * GET /api/admin/smoke-tests/stream  (SSE — preferred)
 *   Streams results as Server-Sent Events. Each exercise emits a 'result' event
 *   as it completes so the UI updates in real-time. Ends with a 'complete' event.
 *   Use this from the browser UI.
 *
 * POST /api/admin/smoke-tests  (legacy JSON bulk)
 *   Runs all tests and returns one JSON payload. Kept for CI scripts.
 *
 * NOTE: These routes are intentionally unauthenticated — this is a local dev
 * platform. If you ever deploy publicly, add auth middleware here.
 */
const express = require('express');
const router = express.Router();
const { runTests } = require('../utils/testRunner');
const { javascriptCourse, expressCourse } = require('../curriculum');

// ─── helpers (mirrors smoke.test.js logic) ───────────────────────────────────

function collectExercises(course) {
  const out = [];
  for (const chapter of course.chapters) {
    for (const ex of chapter.exercises) {
      out.push({ ...ex, courseTitle: course.title, chapterTitle: chapter.title });
    }
  }
  return out;
}

function buildBrokenStub(exercise) {
  if (exercise.sandboxSetup) {
    return `const express = require('express');\nconst app = express();\napp.use(express.json());\napp.listen(3000);`;
  }
  const sol = exercise.solution || '';
  const funcNames = new Set();
  for (const m of sol.matchAll(/^(?:function|async function)\s+(\w+)/gm)) funcNames.add(m[1]);
  for (const m of sol.matchAll(/^(?:const|let|var)\s+(\w+)\s*=/gm)) funcNames.add(m[1]);
  const classNames = new Set();
  for (const m of sol.matchAll(/^class\s+(\w+)/gm)) classNames.add(m[1]);

  const lines = [];
  for (const name of classNames) lines.push(`class ${name} {\n  constructor(...args) {}\n}`);
  for (const name of funcNames) {
    if (!classNames.has(name)) lines.push(`function ${name}(...args) { return undefined; }`);
  }
  return lines.length ? lines.join('\n') : '// broken stub';
}

// ─── GET /api/admin/smoke-tests/stream  (SSE — real-time streaming) ─────────
//
// Each exercise emits a JSON-serialized 'result' event as it completes.
// A final 'complete' event carries the summary totals.
// The client receives results progressively — no waiting for all tests to finish.

router.get('/smoke-tests/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const emit = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const allExercises = [
      ...collectExercises(javascriptCourse),
      ...collectExercises(expressCourse),
    ];

    emit('start', { total: allExercises.length });

    let totalPassed = 0;
    let totalFailed = 0;

    for (const exercise of allExercises) {
      const item = {
        exerciseId: exercise.id,
        title: exercise.title,
        courseTitle: exercise.courseTitle,
        chapterTitle: exercise.chapterTitle,
        accept: null,
        reject: null,
      };

      const acceptResult = await runTests(exercise, exercise.solution || '');
      item.accept = {
        passed: acceptResult.passed,
        error: acceptResult.error || null,
        failedTests: (acceptResult.testResults || [])
          .filter(t => !t.passed)
          .map(t => ({ description: t.description, message: t.message })),
      };
      if (acceptResult.passed) totalPassed++; else totalFailed++;

      if (!exercise.tests || exercise.tests.length === 0) {
        item.reject = { passed: true, skipped: true };
        totalPassed++;
      } else {
        const brokenCode = buildBrokenStub(exercise);
        const rejectResult = await runTests(exercise, brokenCode);
        const someFailed = !rejectResult.passed ||
          (rejectResult.testResults || []).some(t => !t.passed);
        item.reject = { passed: someFailed, skipped: false };
        if (someFailed) totalPassed++; else totalFailed++;
      }

      emit('result', item);
    }

    emit('complete', {
      total: totalPassed + totalFailed,
      passed: totalPassed,
      failed: totalFailed,
      allGreen: totalFailed === 0,
    });
  } catch (e) {
    emit('error', { message: 'Smoke test runner crashed: ' + e.message });
  }

  res.end();
});

// ─── POST /api/admin/smoke-tests  (legacy JSON bulk — kept for CI scripts) ──

router.post('/smoke-tests', async (req, res) => {
  try {
    const allExercises = [
      ...collectExercises(javascriptCourse),
      ...collectExercises(expressCourse),
    ];

    const results = [];
    let totalPassed = 0;
    let totalFailed = 0;

    for (const exercise of allExercises) {
      const item = {
        exerciseId: exercise.id,
        title: exercise.title,
        courseTitle: exercise.courseTitle,
        chapterTitle: exercise.chapterTitle,
        accept: null,
        reject: null,
      };

      // ── ACCEPT check ───────────────────────────────────────────────────────
      const acceptResult = await runTests(exercise, exercise.solution || '');
      item.accept = {
        passed: acceptResult.passed,
        error: acceptResult.error || null,
        failedTests: (acceptResult.testResults || [])
          .filter(t => !t.passed)
          .map(t => ({ description: t.description, message: t.message })),
      };
      if (acceptResult.passed) totalPassed++; else totalFailed++;

      // ── REJECT check ───────────────────────────────────────────────────────
      if (!exercise.tests || exercise.tests.length === 0) {
        item.reject = { passed: true, skipped: true };
        totalPassed++;
      } else {
        const brokenCode = buildBrokenStub(exercise);
        const rejectResult = await runTests(exercise, brokenCode);
        const someFailed = !rejectResult.passed ||
          (rejectResult.testResults || []).some(t => !t.passed);
        item.reject = { passed: someFailed, skipped: false };
        if (someFailed) totalPassed++; else totalFailed++;
      }

      results.push(item);
    }

    res.json({
      summary: {
        total: totalPassed + totalFailed,
        passed: totalPassed,
        failed: totalFailed,
        allGreen: totalFailed === 0,
      },
      results,
    });
  } catch (e) {
    res.status(500).json({ error: 'Smoke test runner crashed: ' + e.message });
  }
});

module.exports = router;
