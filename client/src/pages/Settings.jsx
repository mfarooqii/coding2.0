import React from 'react';
import { useRouter } from '../router';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../hooks/useToast';

export default function Settings() {
  const { push } = useRouter();
  const { user, clearAuth } = useAuthStore();
  const toast = useToast();

  const handleClearProgress = () => {
    if (!window.confirm('Clear all progress? This cannot be undone.')) return;
    clearAuth();
    toast.info('Data cleared. Please log in again.');
    push('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => push('/dashboard')}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Settings</h1>
            <p className="text-sm text-gray-500">Manage your account</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Account info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Account</h2>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center text-2xl">
              👤
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-900">{user?.username}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Danger zone */}
        <div className="bg-white rounded-xl shadow-sm border border-red-100 p-6">
          <h2 className="text-lg font-semibold text-red-600 mb-2">Danger Zone</h2>
          <p className="text-sm text-gray-500 mb-4">
            This will log you out and clear all locally stored data.
          </p>
          <button
            onClick={handleClearProgress}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition"
          >
            Clear Data & Log Out
          </button>
        </div>

        <div className="text-center">
          <button
            onClick={() => { clearAuth(); push('/login'); }}
            className="text-sm text-gray-500 hover:text-indigo-600 underline transition"
          >
            Log out
          </button>
        </div>
      </main>
    </div>
  );
}
