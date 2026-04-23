import { useState, useEffect, useCallback } from 'react';

const API = 'http://localhost:5000';

// ─── Status badge ─────────────────────────────────────────────────────────────
function Badge({ passed, skipped }) {
  if (skipped) return <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-500">—</span>;
  return passed
    ? <span className="text-xs px-2 py-0.5 rounded-full bg-green-900 text-green-400 font-semibold">✓ PASS</span>
    : <span className="text-xs px-2 py-0.5 rounded-full bg-red-900 text-red-400 font-semibold">✗ FAIL</span>;
}

// ─── Single exercise row ──────────────────────────────────────────────────────
function ExerciseRow({ item }) {
  const [expanded, setExpanded] = useState(false);
  const hasIssue = !item.accept.passed || (item.reject && !item.reject.passed && !item.reject.skipped);

  return (
    <>
      <tr
        className={`border-b border-gray-800 transition-colors ${hasIssue ? 'bg-red-950/30' : 'hover:bg-gray-800/40'} ${hasIssue ? 'cursor-pointer' : ''}`}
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
          <Badge passed={item.accept.passed} />
        </td>
        <td className="px-4 py-2 text-center">
          <Badge passed={item.reject?.passed} skipped={item.reject?.skipped} />
        </td>
        <td className="px-4 py-2 text-center text-gray-600 text-xs">
          {hasIssue ? (expanded ? '▾' : '▸') : ''}
        </td>
      </tr>
      {/* Expandable failure details */}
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
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastRun, setLastRun] = useState(null);

  const runTests = useCallback(async () => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(`${API}/api/admin/smoke-tests`, { method: 'POST' });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const json = await res.json();
      setData(json);
      setLastRun(new Date().toLocaleTimeString());
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, []);

  // Auto-run on mount
  useEffect(() => { runTests(); }, [runTests]);

  // Group results by courseTitle
  const grouped = {};
  if (data?.results) {
    for (const item of data.results) {
      if (!grouped[item.courseTitle]) grouped[item.courseTitle] = [];
      grouped[item.courseTitle].push(item);
    }
  }

  const summary = data?.summary;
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
          {lastRun && !loading && (
            <span className="text-xs text-gray-600">Last run: {lastRun}</span>
          )}
          {summary && (
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${allGreen ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
              {summary.passed}/{summary.total} passing
            </span>
          )}
          <button
            onClick={runTests}
            disabled={loading}
            className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg transition-colors font-semibold"
          >
            {loading ? 'Running…' : 'Run Again'}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <div className="text-sm text-gray-400">Running ACCEPT + REJECT checks for all exercises…</div>
            <div className="text-xs text-gray-600">This takes about 2–5 seconds</div>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="m-6 p-4 bg-red-950 border border-red-800 rounded-lg">
            <div className="text-sm font-semibold text-red-400 mb-1">Failed to run smoke tests</div>
            <div className="text-xs text-red-300 font-mono">{error}</div>
            <div className="text-xs text-gray-500 mt-2">Make sure the server is running on port 5000.</div>
          </div>
        )}

        {/* Results */}
        {data && !loading && (
          <>
            {/* Summary banner */}
            <div className={`mx-4 mt-4 mb-2 p-3 rounded-lg border ${allGreen ? 'bg-green-950/50 border-green-800' : 'bg-red-950/50 border-red-800'}`}>
              <div className={`text-sm font-bold ${allGreen ? 'text-green-400' : 'text-red-400'}`}>
                {allGreen
                  ? `✅ All ${summary.passed} smoke tests passing — every exercise is bulletproof!`
                  : `❌ ${summary.failed} smoke test${summary.failed !== 1 ? 's' : ''} failing — click failing rows for details`}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {summary.total} total checks ({summary.total / 2} exercises × ACCEPT + REJECT)
                {!allGreen && ' · Failing exercises are highlighted in red'}
              </div>
            </div>

            {/* Legend */}
            <div className="mx-4 mb-4 flex items-center gap-4 text-xs text-gray-500">
              <span><span className="text-green-400 font-bold">ACCEPT</span> — solution must pass all tests</span>
              <span>·</span>
              <span><span className="text-orange-400 font-bold">REJECT</span> — broken stub must fail at least one test</span>
            </div>

            {/* Exercise tables grouped by course */}
            <div className="mx-4">
              {Object.entries(grouped).map(([courseTitle, exercises]) => (
                <CourseSection key={courseTitle} title={courseTitle} exercises={exercises} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
