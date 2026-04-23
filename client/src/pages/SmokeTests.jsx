import { useState, useEffect, useCallback, useRef } from 'react';

const API = 'http://localhost:5000';

// ─── Status badge ─────────────────────────────────────────────────────────────
function Badge({ passed, skipped, pending }) {
  if (pending) return <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-600 animate-pulse">···</span>;
  if (skipped) return <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-500">—</span>;
  return passed
    ? <span className="text-xs px-2 py-0.5 rounded-full bg-green-900 text-green-400 font-semibold">✓ PASS</span>
    : <span className="text-xs px-2 py-0.5 rounded-full bg-red-900 text-red-400 font-semibold">✗ FAIL</span>;
}

// ─── Single exercise row ──────────────────────────────────────────────────────
function ExerciseRow({ item }) {
  const [expanded, setExpanded] = useState(false);
  const isPending = !item.accept;
  const hasIssue = !isPending && (!item.accept.passed || (item.reject && !item.reject.passed && !item.reject.skipped));

  return (
    <>
      <tr
        className={`border-b border-gray-800 transition-colors ${hasIssue ? 'bg-red-950/30 cursor-pointer' : isPending ? 'opacity-40' : 'hover:bg-gray-800/40'}`}
        onClick={() => hasIssue && setExpanded(e => !e)}
      >
        <td className="px-4 py-2">
          <span className="text-xs font-mono text-gray-500">{item.exerciseId}</span>
        </td>
        <td className="px-4 py-2">
          <div className="text-sm text-gray-200 font-medium">{item.title}</div>
          <div className="text-xs text-gray-500">{item.chapterTitle}</div>
        </td>
        <td className="px-4 py-2 text-center">
          <Badge passed={item.accept?.passed} pending={isPending} />
        </td>
        <td className="px-4 py-2 text-center">
          <Badge passed={item.reject?.passed} skipped={item.reject?.skipped} pending={isPending} />
        </td>
        <td className="px-4 py-2 text-center text-gray-600 text-xs">
          {hasIssue ? (expanded ? '▾' : '▸') : ''}
        </td>
      </tr>
      {expanded && hasIssue && (
        <tr className="bg-red-950/20 border-b border-gray-800">
          <td colSpan={5} className="px-6 py-3">
            {!item.accept.passed && (
              <div className="mb-2">
                <div className="text-xs font-semibold text-red-400 mb-1">❌ ACCEPT failed — solution doesn't pass its own tests:</div>
                {item.accept.error && (
                  <div className="text-xs font-mono text-red-300 bg-gray-900 rounded p-2 mb-1">{item.accept.error}</div>
                )}
                {item.accept.failedTests.map((t, i) => (
                  <div key={i} className="text-xs text-red-300 font-mono bg-gray-900 rounded p-2 mb-1">
                    <span className="text-red-500 font-semibold">✗ {t.description}</span>
                    {t.message && <div className="text-red-400 mt-0.5">{t.message}</div>}
                  </div>
                ))}
              </div>
            )}
            {item.reject && !item.reject.passed && !item.reject.skipped && (
              <div>
                <div className="text-xs font-semibold text-orange-400 mb-1">⚠️ REJECT failed — a broken stub passes all tests (tests are too lenient)</div>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Course section ───────────────────────────────────────────────────────────
function CourseSection({ title, exercises }) {
  return (
    <div className="mb-6">
      <div className="px-4 py-2 bg-gray-800/60 border-y border-gray-700">
        <span className="text-sm font-bold text-white">{title}</span>
        <span className="text-xs text-gray-500 ml-2">({exercises.length} exercises)</span>
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-800 text-left">
            <th className="px-4 py-2 text-xs text-gray-500 font-semibold w-24">ID</th>
            <th className="px-4 py-2 text-xs text-gray-500 font-semibold">Exercise</th>
            <th className="px-4 py-2 text-xs text-gray-500 font-semibold text-center w-24">ACCEPT</th>
            <th className="px-4 py-2 text-xs text-gray-500 font-semibold text-center w-24">REJECT</th>
            <th className="w-6" />
          </tr>
        </thead>
        <tbody>
          {exercises.map(item => (
            <ExerciseRow key={item.exerciseId} item={item} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main SmokeTests page ─────────────────────────────────────────────────────
export default function SmokeTests({ onBack }) {
  // Streaming state — results accumulate as SSE events arrive
  const [results, setResults] = useState([]);      // exercise results so far
  const [total, setTotal] = useState(null);        // total exercise count from 'start' event
  const [summary, setSummary] = useState(null);    // filled on 'complete' event
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [lastRun, setLastRun] = useState(null);
  const [elapsed, setElapsed] = useState(null);
  const startTimeRef = useRef(null);
  const esRef = useRef(null);

  const runTests = useCallback(() => {
    // Close any existing stream
    if (esRef.current) { esRef.current.close(); esRef.current = null; }

    setRunning(true);
    setError(null);
    setResults([]);
    setTotal(null);
    setSummary(null);
    setElapsed(null);
    startTimeRef.current = Date.now();

    const es = new EventSource(`${API}/api/admin/smoke-tests/stream`);
    esRef.current = es;

    es.addEventListener('start', (e) => {
      const data = JSON.parse(e.data);
      setTotal(data.total);
    });

    es.addEventListener('result', (e) => {
      const item = JSON.parse(e.data);
      setResults(prev => [...prev, item]);
    });

    es.addEventListener('complete', (e) => {
      const data = JSON.parse(e.data);
      setSummary(data);
      setElapsed(Date.now() - startTimeRef.current);
      setLastRun(new Date().toLocaleTimeString());
      setRunning(false);
      es.close();
      esRef.current = null;
    });

    es.addEventListener('error', (e) => {
      try {
        const data = JSON.parse(e.data);
        setError(data.message);
      } catch {
        setError('Connection to server lost. Is the server running on port 5000?');
      }
      setRunning(false);
      es.close();
      esRef.current = null;
    });

    es.onerror = () => {
      if (running) {
        setError('Connection to server lost. Is the server running on port 5000?');
        setRunning(false);
        es.close();
        esRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-run on mount
  useEffect(() => {
    runTests();
    return () => { if (esRef.current) esRef.current.close(); };
  }, [runTests]);

  // Group results + pending placeholders by course
  // While running, show a skeleton row for exercises not yet received
  const grouped = {};
  for (const item of results) {
    if (!grouped[item.courseTitle]) grouped[item.courseTitle] = [];
    grouped[item.courseTitle].push(item);
  }

  const done = results.length;
  const allGreen = summary?.allGreen;

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-white overflow-hidden">
      {/* Top bar */}
      <div className="h-12 flex-shrink-0 bg-gray-900 border-b border-gray-800 flex items-center px-4 gap-3">
        <button
          onClick={onBack}
          className="text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-1"
        >
          ← Back
        </button>
        <div className="w-px h-5 bg-gray-700" />
        <span className="text-sm font-bold text-white">🔥 Smoke Tests</span>
        <span className="text-xs text-gray-500">— Exercise Validation Dashboard</span>

        <div className="ml-auto flex items-center gap-3">
          {lastRun && !running && (
            <span className="text-xs text-gray-600">
              Last run: {lastRun}{elapsed != null ? ` · ${elapsed}ms` : ''}
            </span>
          )}
          {summary && (
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${allGreen ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
              {summary.passed}/{summary.total} passing
            </span>
          )}
          <button
            onClick={runTests}
            disabled={running}
            className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg transition-colors font-semibold"
          >
            {running ? 'Running…' : 'Run Again'}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">

        {/* Live progress bar while running */}
        {running && total != null && (
          <div className="px-4 pt-4 pb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-400 font-semibold">
                Testing exercises… {done}/{total}
              </span>
              <span className="text-xs text-gray-600">
                {Math.round((done / total) * 100)}%
              </span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-1.5">
              <div
                className="bg-blue-500 h-1.5 rounded-full transition-all duration-200"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </div>
            <div className="text-xs text-gray-600 mt-1">
              {done > 0 && `Last: ${results[done - 1]?.exerciseId}`}
            </div>
          </div>
        )}

        {/* Connecting / waiting for first event */}
        {running && total == null && (
          <div className="flex flex-col items-center justify-center h-40 gap-3">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <div className="text-sm text-gray-400">Connecting to test runner…</div>
          </div>
        )}

        {/* Error state */}
        {error && !running && (
          <div className="m-6 p-4 bg-red-950 border border-red-800 rounded-lg">
            <div className="text-sm font-semibold text-red-400 mb-1">Failed to run smoke tests</div>
            <div className="text-xs text-red-300 font-mono">{error}</div>
            <div className="text-xs text-gray-500 mt-2">Make sure the server is running on port 5000.</div>
          </div>
        )}

        {/* Summary banner — shown once complete */}
        {summary && !running && (
          <div className={`mx-4 mt-4 mb-2 p-3 rounded-lg border ${allGreen ? 'bg-green-950/50 border-green-800' : 'bg-red-950/50 border-red-800'}`}>
            <div className={`text-sm font-bold ${allGreen ? 'text-green-400' : 'text-red-400'}`}>
              {allGreen
                ? `✅ All ${summary.passed} smoke tests passing — every exercise is bulletproof!`
                : `❌ ${summary.failed} smoke test${summary.failed !== 1 ? 's' : ''} failing — click failing rows for details`}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {summary.total} total checks ({summary.total / 2} exercises × ACCEPT + REJECT)
              {elapsed != null && ` · completed in ${elapsed}ms`}
              {!allGreen && ' · Failing exercises are highlighted in red'}
            </div>
          </div>
        )}

        {/* Legend */}
        {results.length > 0 && (
          <div className="mx-4 mb-4 flex items-center gap-4 text-xs text-gray-500">
            <span><span className="text-green-400 font-bold">ACCEPT</span> — solution must pass all tests</span>
            <span>·</span>
            <span><span className="text-orange-400 font-bold">REJECT</span> — broken stub must fail at least one test</span>
          </div>
        )}

        {/* Exercise tables grouped by course — populated progressively */}
        {results.length > 0 && (
          <div className="mx-4">
            {Object.entries(grouped).map(([courseTitle, exercises]) => (
              <CourseSection key={courseTitle} title={courseTitle} exercises={exercises} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

