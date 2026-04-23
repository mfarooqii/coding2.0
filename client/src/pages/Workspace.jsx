import { useState, useEffect, useCallback, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  getProgress, markComplete, isCompleted,
  getTries, incrementTries, resetTries,
  markAllComplete, markUpToComplete
} from '../store/progressStore.jsx';

const API = 'http://localhost:5000';
const MAX_TRIES_FOR_SOLUTION = 5;

// ─── Sidebar: Chapter/Exercise Tree ──────────────────────────────────────────
function Sidebar({ chapters, currentExerciseId, courseId, onSelect, onUnlockAll, onStartFrom }) {
  const progress = getProgress(courseId);
  const completed = progress.completed || [];
  const [openChapters, setOpenChapters] = useState({});

  // Auto-open the chapter containing the current exercise
  useEffect(() => {
    if (!currentExerciseId || !chapters.length) return;
    for (const ch of chapters) {
      if (ch.exercises.some(e => e.id === currentExerciseId)) {
        setOpenChapters(prev => ({ ...prev, [ch.id]: true }));
        return;
      }
    }
  }, [currentExerciseId, chapters]);

  // Figure out which exercises are locked
  // An exercise is unlocked if all previous exercises in this course are completed
  const allExercises = chapters.flatMap(ch => ch.exercises);
  const isUnlocked = (exerciseId) => {
    const idx = allExercises.findIndex(e => e.id === exerciseId);
    if (idx === 0) return true;
    // Unlock if the previous exercise is completed
    return completed.includes(allExercises[idx - 1].id);
  };

  const toggleChapter = (id) => setOpenChapters(p => ({ ...p, [id]: !p[id] }));

  return (
    <div className="w-56 flex-shrink-0 bg-gray-950 border-r border-gray-800 flex flex-col overflow-hidden">
      <div className="p-3 border-b border-gray-800 flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Exercises</div>
          <div className="text-xs text-gray-600 mt-1">
            {completed.length}/{allExercises.length} done
          </div>
        </div>
        <button
          onClick={onUnlockAll}
          title="Unlock all exercises — marks everything as done so you can jump anywhere"
          className="flex-shrink-0 text-xs px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-400 hover:text-yellow-300 transition-colors"
        >
          🔓
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {chapters.map(ch => {
          const chCompleted = ch.exercises.filter(e => completed.includes(e.id)).length;
          const isOpen = openChapters[ch.id] !== false; // default open
          return (
            <div key={ch.id}>
              <button
                onClick={() => toggleChapter(ch.id)}
                className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-800 transition-colors"
              >
                <div>
                  <div className="text-xs font-semibold text-gray-300 leading-tight">Ch {ch.order}: {ch.title}</div>
                  <div className="text-xs text-gray-600">{chCompleted}/{ch.exercises.length}</div>
                </div>
                <span className="text-gray-600 text-xs">{isOpen ? '▾' : '▸'}</span>
              </button>
              {isOpen && (
                <div className="pl-2">
                  {ch.exercises.map(ex => {
                    const done = completed.includes(ex.id);
                    const active = ex.id === currentExerciseId;
                    const unlocked = isUnlocked(ex.id);
                    return (
                      <button
                        key={ex.id}
                        onClick={() => unlocked ? onSelect(ex.id) : onStartFrom(ex.id)}
                        title={!unlocked ? 'Click to start from here — marks all previous exercises as done' : undefined}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 transition-colors border-l-2 ${
                          active
                            ? 'border-blue-500 bg-blue-950 text-blue-300'
                            : done
                            ? 'border-green-700 hover:bg-gray-800 text-gray-300'
                            : unlocked
                            ? 'border-transparent hover:bg-gray-800 text-gray-400'
                            : 'border-transparent hover:bg-gray-800 text-gray-600 hover:text-gray-300'
                        }`}
                      >
                        <span className="flex-shrink-0 w-4 text-center">
                          {done ? '✅' : unlocked ? '○' : '▶'}
                        </span>
                        <span className="truncate">{ex.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Instructions Panel ───────────────────────────────────────────────────────
function InstructionsPanel({ exercise, tries, onShowSolution, showSolution }) {
  const hintsToShow = Math.min(tries, (exercise.hints || []).length);
  const canShowSolution = tries >= MAX_TRIES_FOR_SOLUTION;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Title */}
      <div className="p-4 border-b border-gray-800 flex-shrink-0">
        <div className="text-xs text-gray-500 mb-1">
          Ch {exercise.chapterOrder} · Exercise {exercise.order}
        </div>
        <h2 className="text-base font-bold text-white">{exercise.title}</h2>
        <p className="text-xs text-gray-400 mt-1">{exercise.description}</p>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Instructions */}
        <div>
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Instructions</div>
          <div className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">{exercise.instructions}</div>
        </div>

        {/* Hints — revealed progressively */}
        {hintsToShow > 0 && (
          <div>
            <div className="text-xs font-semibold text-yellow-500 uppercase tracking-wider mb-2">💡 Hints ({hintsToShow}/{exercise.hints.length})</div>
            <div className="space-y-2">
              {exercise.hints.slice(0, hintsToShow).map((hint, i) => (
                <div key={i} className="bg-yellow-950 border border-yellow-800 rounded-lg p-3 text-xs text-yellow-200">
                  <span className="font-semibold text-yellow-400">Hint {i + 1}:</span> {hint}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Locked hints indicator */}
        {hintsToShow < (exercise.hints || []).length && tries > 0 && (
          <div className="text-xs text-gray-600 text-center py-2">
            {(exercise.hints.length - hintsToShow)} more hint{exercise.hints.length - hintsToShow !== 1 ? 's' : ''} unlock on failed attempts
          </div>
        )}

        {/* Solution */}
        {canShowSolution && (
          <div>
            <div className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-2">🔓 Solution Unlocked</div>
            {showSolution ? (
              <pre className="bg-gray-900 border border-purple-800 rounded-lg p-3 text-xs text-green-300 overflow-x-auto whitespace-pre-wrap">
                {exercise.solution}
              </pre>
            ) : (
              <button
                onClick={onShowSolution}
                className="w-full py-2 px-4 bg-purple-900 hover:bg-purple-800 border border-purple-700 rounded-lg text-xs text-purple-300 transition-colors"
              >
                Show Solution
              </button>
            )}
          </div>
        )}

        {/* No hints yet prompt */}
        {tries === 0 && (
          <div className="text-xs text-gray-600 text-center py-4 border border-gray-800 rounded-lg">
            Hints unlock after failed attempts.<br />Give it a try first! 💪
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Test Results Panel ───────────────────────────────────────────────────────
function TestResults({ result, loading }) {
  if (loading) return (
    <div className="p-4 flex items-center gap-2 text-gray-400 text-sm">
      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      Running tests...
    </div>
  );
  if (!result) return (
    <div className="p-4 text-xs text-gray-600">
      Click "Run Code" to execute and test your solution.
    </div>
  );

  return (
    <div className="p-3 overflow-y-auto">
      {/* Overall status */}
      <div className={`flex items-center gap-2 mb-3 p-2 rounded-lg text-sm font-semibold ${result.passed ? 'bg-green-950 text-green-400' : 'bg-red-950 text-red-400'}`}>
        <span>{result.passed ? '✅ All tests passed!' : '❌ Tests failed'}</span>
      </div>

      {/* Error */}
      {result.error && (
        <div className="mb-3 p-2 bg-red-950 border border-red-800 rounded text-xs text-red-300 font-mono whitespace-pre-wrap">
          {result.error}
        </div>
      )}

      {/* Console output */}
      {result.output && result.output.length > 0 && (
        <div className="mb-3">
          <div className="text-xs text-gray-500 mb-1 font-semibold">Console Output</div>
          <pre className="bg-gray-950 border border-gray-800 rounded p-2 text-xs text-gray-300 overflow-x-auto whitespace-pre-wrap">
            {result.output.join('\n')}
          </pre>
        </div>
      )}

      {/* Test cases */}
      {result.testResults && result.testResults.length > 0 && (
        <div>
          <div className="text-xs text-gray-500 mb-1 font-semibold">Test Cases</div>
          <div className="space-y-1">
            {result.testResults.map((t, i) => (
              <div key={i} className={`flex items-start gap-2 p-2 rounded text-xs ${t.passed ? 'bg-green-950 text-green-300' : 'bg-red-950 text-red-300'}`}>
                <span className="flex-shrink-0">{t.passed ? '✓' : '✗'}</span>
                <div>
                  <div className="font-medium">{t.description}</div>
                  {!t.passed && t.message && (
                    <div className="text-red-400 mt-1 font-mono">{t.message}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Workspace ───────────────────────────────────────────────────────────
export default function Workspace({ courseId, onBack }) {
  const [chapters, setChapters] = useState([]);
  const [currentExerciseId, setCurrentExerciseId] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [tries, setTries] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [loadingExercise, setLoadingExercise] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);

  // Load chapters on mount
  useEffect(() => {
    fetch(`${API}/api/courses/${courseId}/chapters`)
      .then(r => r.json())
      .then(data => {
        setChapters(data);
        // Find first uncompleted exercise
        const progress = getProgress(courseId);
        const allExercises = data.flatMap(ch => ch.exercises);
        const firstUncompleted = allExercises.find(e => !progress.completed.includes(e.id));
        const startId = firstUncompleted ? firstUncompleted.id : allExercises[0]?.id;
        if (startId) loadExercise(startId);
      })
      .catch(console.error);
  }, [courseId]);

  const loadExercise = useCallback((exerciseId) => {
    setLoadingExercise(true);
    setResult(null);
    setJustCompleted(false);
    const t = getTries(exerciseId);
    setTries(t);
    setShowSolution(false);
    setCompleted(isCompleted(courseId, exerciseId));

    fetch(`${API}/api/exercises/${exerciseId}`)
      .then(r => r.json())
      .then(data => {
        setExercise(data);
        setCurrentExerciseId(exerciseId);
        setCode(data.initialCode || '');
        setLoadingExercise(false);
      })
      .catch(e => { console.error(e); setLoadingExercise(false); });
  }, [courseId]);

  const runCode = useCallback(async () => {
    if (!exercise || running) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch(`${API}/api/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId: exercise.id, code }),
      });
      const data = await res.json();
      setResult(data);

      if (data.passed) {
        // Mark complete in localStorage
        markComplete(courseId, exercise.id);
        setCompleted(true);
        setJustCompleted(true);
        // Force sidebar refresh
        setTries(getTries(exercise.id));
      } else {
        // Increment tries on failure
        const newTries = incrementTries(exercise.id);
        setTries(newTries);
      }
    } catch (e) {
      setResult({ passed: false, error: e.message, testResults: [], output: [] });
    }
    setRunning(false);
  }, [exercise, code, courseId, running]);

  const resetCode = () => {
    if (!exercise) return;
    setCode(exercise.initialCode || '');
    setResult(null);
  };

  const handleUnlockAll = useCallback(() => {
    const allIds = chapters.flatMap(ch => ch.exercises).map(e => e.id);
    markAllComplete(courseId, allIds);
    // Shallow-copy chapters array to trigger Sidebar re-render (re-reads localStorage)
    setChapters(prev => [...prev]);
  }, [chapters, courseId]);

  const handleStartFrom = useCallback((exerciseId) => {
    const allIds = chapters.flatMap(ch => ch.exercises).map(e => e.id);
    markUpToComplete(courseId, exerciseId, allIds);
    loadExercise(exerciseId);
  }, [chapters, courseId, loadExercise]);

  const nextExercise = () => {
    const allExercises = chapters.flatMap(ch => ch.exercises);
    const idx = allExercises.findIndex(e => e.id === currentExerciseId);
    if (idx < allExercises.length - 1) {
      loadExercise(allExercises[idx + 1].id);
    }
  };

  const prevExercise = () => {
    const allExercises = chapters.flatMap(ch => ch.exercises);
    const idx = allExercises.findIndex(e => e.id === currentExerciseId);
    if (idx > 0) loadExercise(allExercises[idx - 1].id);
  };

  const allExercises = chapters.flatMap(ch => ch.exercises);
  const currentIdx = allExercises.findIndex(e => e.id === currentExerciseId);
  const isLast = currentIdx === allExercises.length - 1;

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
        <span className="text-sm font-semibold text-white capitalize">{courseId === 'javascript' ? '⚡ JavaScript Mastery' : '🚂 Express.js Mastery'}</span>
        {exercise && (
          <>
            <div className="w-px h-5 bg-gray-700" />
            <span className="text-sm text-gray-400 truncate">{exercise.chapterTitle} — {exercise.title}</span>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {tries > 0 && !completed && (
            <span className="text-xs text-orange-400">Attempt {tries}/{MAX_TRIES_FOR_SOLUTION}</span>
          )}
          {completed && <span className="text-xs text-green-400 font-semibold">✅ Completed</span>}
        </div>
      </div>

      {/* Main 3-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Panel 1: Chapter/Exercise Sidebar */}
        <Sidebar
          chapters={chapters}
          currentExerciseId={currentExerciseId}
          courseId={courseId}
          onSelect={loadExercise}
          onUnlockAll={handleUnlockAll}
          onStartFrom={handleStartFrom}
        />

        {/* Panel 2: Monaco Editor */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {loadingExercise ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-hidden">
                <Editor
                  height="100%"
                  language="javascript"
                  theme="vs-dark"
                  value={code}
                  onChange={(v) => setCode(v || '')}
                  options={{
                    fontSize: 14,
                    minimap: { enabled: false },
                    wordWrap: 'on',
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    insertSpaces: true,
                    renderWhitespace: 'selection',
                    suggestOnTriggerCharacters: true,
                    padding: { top: 12, bottom: 12 },
                  }}
                />
              </div>

              {/* Editor bottom bar */}
              <div className="h-12 flex-shrink-0 bg-gray-900 border-t border-gray-800 flex items-center px-4 gap-3">
                <button
                  onClick={resetCode}
                  className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-300 transition-colors"
                >
                  Reset
                </button>
                <button
                  onClick={prevExercise}
                  disabled={currentIdx <= 0}
                  className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed rounded text-gray-300 transition-colors"
                >
                  ← Prev
                </button>
                <button
                  onClick={nextExercise}
                  disabled={currentIdx >= allExercises.length - 1 || (!completed && !isCompleted(courseId, currentExerciseId))}
                  className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed rounded text-gray-300 transition-colors"
                  title={!completed ? 'Complete this exercise to proceed' : ''}
                >
                  Next →
                </button>
                <div className="flex-1" />
                <span className="text-xs text-gray-600">
                  {currentIdx + 1} / {allExercises.length}
                </span>
                <button
                  onClick={runCode}
                  disabled={running}
                  className="px-5 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed rounded text-sm font-semibold text-white transition-colors flex items-center gap-2"
                >
                  {running ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Running...
                    </>
                  ) : '▶ Run Code'}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Panel 3: Instructions + Results */}
        <div className="w-80 flex-shrink-0 border-l border-gray-800 flex flex-col overflow-hidden">
          {/* Instructions (top 55%) */}
          <div className="flex-1 overflow-hidden border-b border-gray-800">
            {exercise ? (
              <InstructionsPanel
                exercise={exercise}
                tries={tries}
                showSolution={showSolution}
                onShowSolution={() => setShowSolution(true)}
              />
            ) : (
              <div className="p-4 text-gray-600 text-sm">Select an exercise to begin</div>
            )}
          </div>

          {/* Output / Test Results (bottom 45%) */}
          <div className="h-64 flex-shrink-0 flex flex-col overflow-hidden">
            <div className="px-3 py-2 border-b border-gray-800 bg-gray-900 flex items-center justify-between flex-shrink-0">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Output</span>
              {result && (
                <span className={`text-xs font-semibold ${result.passed ? 'text-green-400' : 'text-red-400'}`}>
                  {result.passed ? '✓ Pass' : `✗ ${result.testResults?.filter(t => !t.passed).length || 0} failed`}
                </span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto">
              <TestResults result={result} loading={running} />
            </div>
          </div>
        </div>
      </div>

      {/* Success celebration overlay */}
      {justCompleted && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setJustCompleted(false)}>
          <div className="bg-gray-900 border border-green-700 rounded-2xl p-8 max-w-sm mx-4 text-center shadow-2xl">
            <div className="text-5xl mb-4">🎉</div>
            <h3 className="text-xl font-bold text-green-400 mb-2">Exercise Complete!</h3>
            <p className="text-gray-400 text-sm mb-6">
              {isLast ? "You've finished the last exercise in this course!" : "Great work! You can now proceed to the next exercise."}
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setJustCompleted(false)}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm text-gray-300 transition-colors"
              >
                Stay Here
              </button>
              {!isLast && (
                <button
                  onClick={() => { setJustCompleted(false); nextExercise(); }}
                  className="px-4 py-2 bg-green-700 hover:bg-green-600 rounded-lg text-sm text-white font-semibold transition-colors"
                >
                  Next Exercise →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
