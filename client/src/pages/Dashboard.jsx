import React, { useState, useEffect } from 'react';
import { useRouter } from '../router';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../hooks/useToast';

const COURSES = [
  {
    id: 'expressjs',
    title: 'Express.js Fundamentals',
    description: 'Learn to build web servers and REST APIs with Express.js. Cover routing, middleware, error handling, and more.',
    icon: '🚀',
    color: 'from-green-400 to-teal-500',
  }
];

export default function Dashboard() {
  const { push } = useRouter();
  const { user, clearAuth, authFetch } = useAuthStore();
  const toast = useToast();
  const [progress, setProgress] = useState({});
  const [exerciseCounts, setExerciseCounts] = useState({});

  useEffect(() => {
    COURSES.forEach(async (course) => {
      try {
        const [exRes, prRes] = await Promise.all([
          authFetch(`http://localhost:5000/api/exercises/${course.id}`),
          authFetch(`http://localhost:5000/api/progress?courseId=${course.id}`),
        ]);
        if (exRes.ok) {
          const exData = await exRes.json();
          setExerciseCounts(prev => ({ ...prev, [course.id]: exData.length }));
        }
        if (prRes.ok) {
          const prData = await prRes.json();
          const completed = prData.progress.filter(p => p.completed).length;
          setProgress(prev => ({ ...prev, [course.id]: completed }));
        }
      } catch (_) {}
    });
  }, [authFetch]);

  const handleLogout = () => {
    clearAuth();
    toast.info('Logged out successfully');
    push('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
              &lt;/&gt;
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Code Academy</h1>
              <p className="text-xs text-gray-500">Learn by building</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full">
              👤 {user?.username || 'User'}
            </span>
            <button
              onClick={() => push('/settings')}
              className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              title="Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <button
              onClick={handleLogout}
              className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
              title="Logout"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Welcome back, {user?.username || 'Learner'}! 👋</h2>
          <p className="text-gray-500 mt-1">Pick up where you left off or start a new course.</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {COURSES.map(course => {
            const total = exerciseCounts[course.id] || 8;
            const done = progress[course.id] || 0;
            const pct = Math.round((done / total) * 100);
            return (
              <div
                key={course.id}
                onClick={() => push('/workspace')}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all cursor-pointer group"
              >
                <div className={`h-3 bg-gradient-to-r ${course.color}`} />
                <div className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <span className="text-4xl">{course.icon}</span>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition">{course.title}</h3>
                      <p className="text-sm text-gray-500 mt-1">{course.description}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                      <span>Progress</span>
                      <span>{done}/{total} exercises • {pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full bg-gradient-to-r ${course.color} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button className="mt-5 w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition group-hover:shadow">
                    {done > 0 ? 'Continue Learning →' : 'Start Course →'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
