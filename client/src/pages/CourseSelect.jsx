import { useEffect, useState } from 'react';
import { getCourseStats } from '../store/progressStore.jsx';

export default function CourseSelect({ onSelect, onOpenSmokeTests }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chaptersMap, setChaptersMap] = useState({});

  useEffect(() => {
    fetch('http://localhost:5000/api/courses')
      .then(r => r.json())
      .then(async (data) => {
        setCourses(data);
        // Fetch chapters for each course to compute progress
        const map = {};
        await Promise.all(data.map(async (c) => {
          try {
            const r = await fetch(`http://localhost:5000/api/courses/${c.id}/chapters`);
            map[c.id] = await r.json();
          } catch {}
        }));
        setChaptersMap(map);
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Loading courses...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-red-400 text-center">
        <p className="text-xl mb-2">Failed to load courses</p>
        <p className="text-sm text-gray-500">{error}</p>
        <p className="text-sm text-gray-500 mt-2">Make sure the server is running on port 5000</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <div className="border-b border-gray-800 bg-gray-900">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <span className="text-2xl">💻</span>
          <div>
            <h1 className="text-xl font-bold text-white">Code Academy</h1>
            <p className="text-xs text-gray-400">Train to senior level, one exercise at a time</p>
          </div>
          <div className="ml-auto">
            <button
              onClick={onOpenSmokeTests}
              className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors font-mono"
              title="Developer tool — run smoke tests for all exercises"
            >
              🔥 Smoke Tests
            </button>
          </div>
        </div>
      </div>

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-6 py-16 text-center">
        <h2 className="text-4xl font-extrabold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Choose Your Path
        </h2>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto">
          Hands-on exercises with real code execution. Master JavaScript and Express.js through practice — not just reading.
        </p>
      </div>

      {/* Course Cards */}
      <div className="max-w-6xl mx-auto px-6 pb-16">
        <div className="grid md:grid-cols-2 gap-6">
          {courses.map(course => {
            const chapters = chaptersMap[course.id] || [];
            const stats = getCourseStats(course.id, chapters);
            return (
              <button
                key={course.id}
                onClick={() => onSelect(course.id)}
                className="group text-left bg-gray-900 border border-gray-700 rounded-2xl p-8 hover:border-gray-500 hover:shadow-2xl transition-all duration-200 hover:-translate-y-1"
              >
                {/* Icon + title */}
                <div className="flex items-start gap-4 mb-4">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${course.color} flex items-center justify-center text-2xl flex-shrink-0`}>
                    {course.icon}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white group-hover:text-blue-300 transition-colors">{course.title}</h3>
                    <div className="flex gap-3 mt-1 text-xs text-gray-500">
                      <span>{course.chapterCount} chapters</span>
                      <span>·</span>
                      <span>{course.totalExercises} exercises</span>
                    </div>
                  </div>
                </div>

                <p className="text-gray-400 text-sm mb-5 leading-relaxed">{course.description}</p>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{stats.completed}/{stats.total} completed</span>
                    <span>{stats.percent}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full bg-gradient-to-r ${course.color} transition-all duration-500`}
                      style={{ width: `${stats.percent}%` }}
                    />
                  </div>
                </div>

                {/* CTA */}
                <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-blue-400 group-hover:text-blue-300">
                  {stats.completed > 0 ? 'Continue →' : 'Start Learning →'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Feature highlights */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16">
          {[
            { icon: '⚡', label: 'Real Execution', desc: 'Code runs in a real Node.js sandbox' },
            { icon: '💡', label: 'Progressive Hints', desc: 'Get hints as you struggle, not upfront' },
            { icon: '📈', label: 'Track Progress', desc: 'Saved locally, always pick up where you left off' },
            { icon: '🎯', label: 'Senior Level', desc: 'Exercises that build real-world skills' },
          ].map(f => (
            <div key={f.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
              <div className="text-2xl mb-2">{f.icon}</div>
              <div className="text-sm font-semibold text-white">{f.label}</div>
              <div className="text-xs text-gray-500 mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
