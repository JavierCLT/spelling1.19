'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserState, WordEntry, AttemptAnalysis } from '@/lib/types';
import { getState, saveState } from '@/lib/storage';
import { findCorrectableWords, updateMastery } from '@/lib/scheduler';
import { analyzeAttempt } from '@/lib/analyzer';
import { speak } from '@/lib/tts';
import TileBoard from '@/components/TileBoard';
import FeedbackCard from '@/components/FeedbackCard';

type Step = 'prompt' | 'writing' | 'checking' | 'corrections' | 'feedback' | 'complete';

const STORY_STARTERS = [
  'One day, I went to...',
  'My friend and I...',
  'I saw a...',
  'First we...',
];

export default function StoryPage() {
  const router = useRouter();
  const [userState, setUserState] = useState<UserState | null>(null);
  const [step, setStep] = useState<Step>('prompt');
  const [storyText, setStoryText] = useState('');
  const [corrections, setCorrections] = useState<Array<{ misspelled: string; suggested: WordEntry; distance: number }>>([]);
  const [currentCorrectionIndex, setCurrentCorrectionIndex] = useState(0);
  const [analysis, setAnalysis] = useState<AttemptAnalysis | null>(null);
  const [correctedWords, setCorrectedWords] = useState<Record<string, string>>({});

  useEffect(() => {
    initSession();
  }, []);

  const initSession = async () => {
    const state = await getState();
    setUserState(state);
  };

  const handleStartWriting = () => {
    setStep('writing');
  };

  const handleCheckStory = () => {
    if (storyText.trim().length < 10) {
      alert('Write at least 2-4 sentences!');
      return;
    }

    setStep('checking');

    // Tokenize and find corrections
    const words = storyText.match(/\b[a-zA-Z]+\b/g) || [];
    const foundCorrections = findCorrectableWords(words, userState!);

    if (foundCorrections.length === 0) {
      setStep('complete');
    } else {
      setCorrections(foundCorrections);
      setCurrentCorrectionIndex(0);
      setStep('corrections');
    }
  };

  const handleCorrectionAttempt = async (attempt: string) => {
    if (!corrections[currentCorrectionIndex]) return;

    const targetWord = corrections[currentCorrectionIndex].suggested;
    const result = analyzeAttempt(targetWord, attempt);
    setAnalysis(result);

    if (result.exactMatch) {
      // Correct! Update state
      const newState = updateMastery(
        userState!,
        targetWord.word,
        true,
        0,
        result.scorePhonemeCoverage
      );

      newState.history.push({
        timestamp: Date.now(),
        word: targetWord.word,
        attempt,
        correct: true,
        hintLevel: 0,
        microLessonCompleted: false,
      });

      await saveState(newState);
      setUserState(newState);

      // Mark as corrected
      const misspelled = corrections[currentCorrectionIndex].misspelled;
      setCorrectedWords({
        ...correctedWords,
        [misspelled]: targetWord.word,
      });

      setStep('feedback');
    } else {
      setStep('feedback');
    }
  };

  const handleContinue = () => {
    if (currentCorrectionIndex + 1 < corrections.length) {
      setCurrentCorrectionIndex(currentCorrectionIndex + 1);
      setAnalysis(null);
      setStep('corrections');
    } else {
      setStep('complete');
    }
  };

  const handleSkipCorrection = () => {
    if (currentCorrectionIndex + 1 < corrections.length) {
      setCurrentCorrectionIndex(currentCorrectionIndex + 1);
      setAnalysis(null);
    } else {
      setStep('complete');
    }
  };

  const applyCorrections = () => {
    let correctedStory = storyText;
    Object.entries(correctedWords).forEach(([misspelled, correct]) => {
      const regex = new RegExp(`\\b${misspelled}\\b`, 'gi');
      correctedStory = correctedStory.replace(regex, correct);
    });
    return correctedStory;
  };

  if (step === 'prompt') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-3xl w-full bg-white p-8 rounded-2xl shadow-lg space-y-6">
          <h1 className="text-4xl font-bold text-primary text-center">
            ✍️ Story Mode
          </h1>
          <p className="text-xl text-gray-600 text-center">
            Write a short story (2-4 sentences). We'll help you with spelling!
          </p>

          <div className="space-y-4">
            <p className="text-lg font-semibold text-gray-700">Story starters (pick one or make your own):</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STORY_STARTERS.map((starter, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setStoryText(starter + ' ');
                    handleStartWriting();
                  }}
                  className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg text-left
                             border-2 border-blue-200 hover:border-blue-400 transition-colors"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleStartWriting}
            className="w-full px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                       hover:bg-primary/90 transition-colors"
          >
            Start Writing
          </button>

          <button
            onClick={() => router.push('/')}
            className="w-full px-8 py-2 text-gray-600 hover:text-primary transition-colors"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (step === 'writing') {
    return (
      <div className="min-h-screen p-4 py-8">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg p-8 space-y-6">
          <h2 className="text-3xl font-bold text-primary text-center">
            Write your story
          </h2>

          <div className="space-y-4">
            <textarea
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              className="w-full h-64 p-4 text-xl border-4 border-gray-300 rounded-lg
                         focus:border-primary focus:outline-none resize-none"
              placeholder="Once upon a time..."
              autoFocus
            />

            <div className="text-sm text-gray-500 text-right">
              {storyText.split(/\s+/).filter(w => w.length > 0).length} words
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleCheckStory}
              disabled={storyText.trim().length < 10}
              className="flex-1 px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                         hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed
                         transition-colors"
            >
              Check My Story
            </button>
            <button
              onClick={() => setStep('prompt')}
              className="px-8 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold
                         hover:bg-gray-400 transition-colors"
            >
              Start Over
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-gray-600">Checking your story...</div>
      </div>
    );
  }

  if (step === 'corrections' && corrections.length > 0) {
    const currentCorrection = corrections[currentCorrectionIndex];
    const targetWord = currentCorrection.suggested;

    return (
      <div className="min-h-screen p-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-4 text-center text-gray-600">
            Word {currentCorrectionIndex + 1} of {corrections.length}
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
            {!analysis ? (
              <>
                <div className="text-center space-y-4">
                  <h2 className="text-2xl font-bold text-gray-800">
                    Let's practice this word:
                  </h2>
                  <p className="text-xl text-gray-600">
                    You wrote: <span className="font-bold text-orange-600">{currentCorrection.misspelled}</span>
                  </p>
                  <p className="text-lg text-gray-500">
                    Try spelling: <span className="font-bold">{targetWord.word}</span>
                  </p>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-lg">{targetWord.examples[0].replace('___', targetWord.word)}</p>
                  </div>
                </div>

                <TileBoard
                  tiles={targetWord.tilesHint || Array.from(new Set('abcdefghijklmnopqrstuvwxyz'.split('')))}
                  targetWord={targetWord.word}
                  onSubmit={handleCorrectionAttempt}
                  mode="input"
                />

                <button
                  onClick={handleSkipCorrection}
                  className="w-full px-6 py-2 text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Skip this word
                </button>
              </>
            ) : (
              <FeedbackCard
                analysis={analysis}
                targetWord={targetWord.word}
                onContinue={handleContinue}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'complete') {
    const finalStory = applyCorrections();

    return (
      <div className="min-h-screen p-4 py-8">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg p-8 space-y-6">
          <div className="text-center space-y-4">
            <div className="text-6xl">🎉</div>
            <h2 className="text-4xl font-bold text-primary">Great story!</h2>
            {corrections.length > 0 && (
              <p className="text-xl text-gray-600">
                You learned {corrections.length} new word{corrections.length > 1 ? 's' : ''}!
              </p>
            )}
          </div>

          <div className="border-4 border-primary rounded-xl p-6 bg-blue-50">
            <h3 className="text-xl font-bold text-gray-800 mb-3">Your story:</h3>
            <p className="text-xl text-gray-700 whitespace-pre-wrap leading-relaxed">
              {finalStory}
            </p>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                setStoryText('');
                setCorrections([]);
                setCorrectedWords({});
                setStep('prompt');
              }}
              className="flex-1 px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                         hover:bg-primary/90 transition-colors"
            >
              Write Another Story
            </button>
            <button
              onClick={() => router.push('/')}
              className="flex-1 px-8 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold text-lg
                         hover:bg-gray-400 transition-colors"
            >
              Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
