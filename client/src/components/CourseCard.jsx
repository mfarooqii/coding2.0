import React from 'react';

export default function CourseCard({ title, description, icon, exerciseCount, done, total, onClick }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition cursor-pointer group"
    >
      <div className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <span className="text-4xl">{icon}</span>
          <div>
            <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition">{title}</h3>
            <p className="text-sm text-gray-500 mt-1">{description}</p>
          </div>
        </div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Progress</span>
          <span>{done}/{total} • {pct}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div className="h-2 rounded-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 text-sm font-medium text-indigo-600 group-hover:bg-indigo-50 transition">
        {done > 0 ? 'Continue →' : 'Start →'}
      </div>
    </div>
  );
}
