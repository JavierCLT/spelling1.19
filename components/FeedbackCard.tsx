'use client';

import { AttemptAnalysis } from '@/lib/types';

interface FeedbackCardProps {
  analysis: AttemptAnalysis;
  targetWord: string;
  onContinue: () => void;
}

export default function FeedbackCard({ analysis, targetWord, onContinue }: FeedbackCardProps) {
  const { exactMatch, scorePhonemeCoverage, errorTags } = analysis;

  const isGoodAttempt = scorePhonemeCoverage >= 0.6;

  return (
    <div className={`p-6 rounded-xl shadow-lg ${
      exactMatch ? 'bg-success/10 border-4 border-success' :
      isGoodAttempt ? 'bg-warning/10 border-4 border-warning' :
      'bg-danger/10 border-4 border-danger'
    }`}>
      <div className="text-center space-y-4">
        <div className="text-6xl">
          {exactMatch ? '🎉' : isGoodAttempt ? '👍' : '🤔'}
        </div>

        <h3 className="text-2xl font-bold">
          {exactMatch ? 'Perfect!' : isGoodAttempt ? 'Good try!' : 'Let\'s learn!'}
        </h3>

        {exactMatch ? (
          <p className="text-xl text-gray-700">
            You spelled <span className="font-bold text-success">{targetWord}</span> correctly!
          </p>
        ) : (
          <div className="space-y-3">
            {isGoodAttempt && (
              <p className="text-lg text-gray-700">
                You got the sounds! {scorePhonemeCoverage >= 0.8 ? '🌟' : ''}
              </p>
            )}

            <p className="text-lg text-gray-700">
              The grown-up spelling is: <span className="font-bold text-primary text-2xl">{targetWord}</span>
            </p>

            {errorTags.includes('missing_silent_e') && (
              <p className="text-base text-gray-600">
                💡 Don't forget the silent 'e' at the end!
              </p>
            )}

            {errorTags.includes('ck_rule_missing') && (
              <p className="text-base text-gray-600">
                💡 After a short vowel, we use 'ck' not just 'k'
              </p>
            )}

            {errorTags.includes('vowel_pattern_confusion') && (
              <p className="text-base text-gray-600">
                💡 Watch out for special vowel patterns!
              </p>
            )}

            {errorTags.includes('digraph_missing') && (
              <p className="text-base text-gray-600">
                💡 Remember the special letter team!
              </p>
            )}
          </div>
        )}

        <button
          onClick={onContinue}
          className="mt-4 px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                     hover:bg-primary/90 transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
