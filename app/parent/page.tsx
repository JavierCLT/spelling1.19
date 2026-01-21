'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserState } from '@/lib/types';
import { getState, resetState, exportData } from '@/lib/storage';
import { getSessionStats } from '@/lib/scheduler';

export default function ParentPage() {
  const router = useRouter();
  const [userState, setUserState] = useState<UserState | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const state = await getState();
    setUserState(state);
    const sessionStats = getSessionStats(state);
    setStats(sessionStats);
  };

  const handleReset = async () => {
    await resetState();
    setShowResetConfirm(false);
    await loadData();
  };

  const handleExport = async () => {
    const data = await exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spelling-tutor-data-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!userState || !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-primary">Parent/Teacher View</h1>
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 text-gray-600 hover:text-primary transition-colors"
            >
              ← Back
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Progress Summary</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                  <div className="text-3xl font-bold text-blue-600">{stats.totalWords}</div>
                  <div className="text-sm text-gray-600">Total Words</div>
                </div>
                <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                  <div className="text-3xl font-bold text-green-600">{stats.masteredWords}</div>
                  <div className="text-sm text-gray-600">Mastered</div>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg border-2 border-orange-200">
                  <div className="text-3xl font-bold text-orange-600">{stats.dueWords}</div>
                  <div className="text-sm text-gray-600">Due for Review</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                  <div className="text-3xl font-bold text-purple-600">{stats.averageInterval}</div>
                  <div className="text-sm text-gray-600">Avg Interval (days)</div>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Recent Activity</h2>
              <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                {userState.history.length === 0 ? (
                  <p className="text-gray-500 text-center">No activity yet</p>
                ) : (
                  <div className="space-y-2">
                    {userState.history.slice(-10).reverse().map((entry, index) => (
                      <div
                        key={index}
                        className={`p-3 rounded-lg ${
                          entry.correct ? 'bg-green-50 border-l-4 border-green-500' : 'bg-orange-50 border-l-4 border-orange-500'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-semibold">{entry.word}</span>
                          <span className="text-sm text-gray-500">
                            {new Date(entry.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          Attempt: {entry.attempt} {entry.correct ? '✓' : '✗'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Word Mastery</h2>
              <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                {Object.keys(userState.wordMastery).length === 0 ? (
                  <p className="text-gray-500 text-center">No words practiced yet</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(userState.wordMastery)
                      .sort((a, b) => b[1].correctCount - a[1].correctCount)
                      .map(([word, mastery]) => (
                        <div
                          key={word}
                          className="p-3 bg-white rounded-lg border-2 border-gray-200"
                        >
                          <div className="font-semibold text-gray-800">{word}</div>
                          <div className="text-sm text-gray-500">
                            {mastery.correctCount}/{mastery.attempts} correct
                          </div>
                          <div className="text-xs text-gray-400">
                            Next: {Math.round((mastery.nextDue - Date.now()) / (1000 * 60 * 60 * 24))}d
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t">
              <button
                onClick={handleExport}
                className="flex-1 px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold
                           hover:bg-blue-600 transition-colors"
              >
                Export Data
              </button>
              <button
                onClick={() => setShowResetConfirm(true)}
                className="flex-1 px-6 py-3 bg-red-500 text-white rounded-lg font-semibold
                           hover:bg-red-600 transition-colors"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </div>
      </div>

      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full space-y-4">
            <h3 className="text-2xl font-bold text-red-600">Confirm Reset</h3>
            <p className="text-gray-700">
              Are you sure you want to reset all progress? This cannot be undone.
            </p>
            <div className="flex gap-4">
              <button
                onClick={handleReset}
                className="flex-1 px-6 py-3 bg-red-500 text-white rounded-lg font-semibold
                           hover:bg-red-600 transition-colors"
              >
                Yes, Reset
              </button>
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold
                           hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
