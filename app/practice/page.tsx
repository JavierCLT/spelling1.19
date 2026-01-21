'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WordEntry, UserState, AttemptAnalysis } from '@/lib/types';
import { getState, saveState } from '@/lib/storage';
import { getNextWord, updateMastery, initializeUserState } from '@/lib/scheduler';
import { analyzeAttempt } from '@/lib/analyzer';
import { speak, speakSentence } from '@/lib/tts';
import { generateMicroLesson } from '@/lib/microLessons';
import SoundBoxes from '@/components/SoundBoxes';
import TileBoard from '@/components/TileBoard';
import FeedbackCard from '@/components/FeedbackCard';
import HintDisplay from '@/components/HintDisplay';
import ProgressBar from '@/components/ProgressBar';
import Confetti from '@/components/Confetti';

type Step = 'loading' | 'intro' | 'sound-boxes' | 'spelling' | 'feedback' | 'micro-lesson' | 'complete';

export default function PracticePage() {
  const router = useRouter();
  const [userState, setUserState] = useState<UserState | null>(null);
  const [currentWord, setCurrentWord] = useState<WordEntry | null>(null);
  const [step, setStep] = useState<Step>('loading');
  const [itemsCompleted, setItemsCompleted] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [analysis, setAnalysis] = useState<AttemptAnalysis | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const MAX_ITEMS = 8;

  // Initialize
  useEffect(() => {
    initSession();
  }, []);

  const initSession = async () => {
    let state = await getState();
    if (!state.lastSession) {
      state = initializeUserState();
      await saveState(state);
    }
    state.lastSession = Date.now();
    setUserState(state);
    loadNextWord(state);
  };

  const loadNextWord = (state: UserState) => {
    const nextWord = getNextWord(state);
    if (!nextWord || itemsCompleted >= MAX_ITEMS) {
      setStep('complete');
      return;
    }
    setCurrentWord(nextWord);
    setStep('intro');
    setHintLevel(0);
    setAttempts(0);
    setAnalysis(null);
  };

  const handleIntro = async () => {
    if (!currentWord) return;

    const sentence = currentWord.examples[0];
    await speakSentence(sentence, currentWord.word);

    setStep('sound-boxes');
  };

  const handleSoundBoxComplete = (count: number) => {
    const isCorrect = count === currentWord!.phonemeCount;
    if (!isCorrect && hintLevel === 0) {
      setHintLevel(1);
      return;
    }
    setStep('spelling');
  };

  const handleSpellingSubmit = async (attempt: string) => {
    if (!currentWord || !userState) return;

    const result = analyzeAttempt(currentWord, attempt);
    setAnalysis(result);
    setAttempts(attempts + 1);

    if (result.exactMatch) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);

      // Update mastery
      const newState = updateMastery(
        userState,
        currentWord.word,
        true,
        hintLevel,
        result.scorePhonemeCoverage
      );

      newState.history.push({
        timestamp: Date.now(),
        word: currentWord.word,
        attempt,
        correct: true,
        hintLevel,
        microLessonCompleted: false,
      });

      await saveState(newState);
      setUserState(newState);
      setStep('feedback');
    } else {
      // Incorrect - offer hints
      if (attempts === 0 && hintLevel < 2) {
        setHintLevel(hintLevel + 1);
      } else if (result.scorePhonemeCoverage >= 0.6) {
        // Good attempt but not perfect - show feedback and maybe micro-lesson
        const newState = updateMastery(
          userState,
          currentWord.word,
          false,
          hintLevel,
          result.scorePhonemeCoverage
        );

        newState.history.push({
          timestamp: Date.now(),
          word: currentWord.word,
          attempt,
          correct: false,
          hintLevel,
          microLessonCompleted: true,
        });

        await saveState(newState);
        setUserState(newState);
        setStep('feedback');
      } else {
        // Poor attempt - give more hints
        if (hintLevel < 4) {
          setHintLevel(hintLevel + 1);
        } else {
          setStep('feedback');
        }
      }
    }
  };

  const handleContinue = () => {
    if (!userState) return;

    setItemsCompleted(itemsCompleted + 1);

    if (itemsCompleted + 1 >= MAX_ITEMS) {
      setStep('complete');
    } else {
      loadNextWord(userState);
    }
  };

  const handlePlayAudio = async () => {
    if (!currentWord) return;
    const sentence = currentWord.examples[0];
    await speakSentence(sentence, currentWord.word);
  };

  if (step === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-gray-600">Loading...</div>
      </div>
    );
  }

  if (step === 'complete') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white p-8 rounded-2xl shadow-lg text-center space-y-6">
          <div className="text-6xl">🎉</div>
          <h2 className="text-4xl font-bold text-primary">Great work!</h2>
          <p className="text-xl text-gray-600">
            You completed {itemsCompleted} words today!
          </p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => router.push('/')}
              className="px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                         hover:bg-primary/90 transition-colors"
            >
              Home
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold text-lg
                         hover:bg-gray-400 transition-colors"
            >
              Practice More
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentWord) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-gray-600">No more words available</div>
      </div>
    );
  }

  const tiles = currentWord.tilesHint ||
    Array.from(new Set('abcdefghijklmnopqrstuvwxyz'.split('')));

  return (
    <div className="min-h-screen p-4 py-8">
      {showConfetti && <Confetti />}

      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <ProgressBar
            current={itemsCompleted}
            total={MAX_ITEMS}
            label="Session Progress"
          />
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-8">
          {step === 'intro' && (
            <div className="text-center space-y-6">
              <div className="text-8xl">👂</div>
              <h2 className="text-3xl font-bold text-gray-800">Listen carefully!</h2>
              <div className="p-6 bg-gray-100 rounded-xl">
                <p className="text-2xl text-gray-700">
                  {currentWord.examples[0].replace('___', '______')}
                </p>
              </div>
              <button
                onClick={handlePlayAudio}
                className="px-8 py-3 bg-blue-500 text-white rounded-lg font-semibold text-lg
                           hover:bg-blue-600 transition-colors"
              >
                🔊 Play Audio
              </button>
              <button
                onClick={handleIntro}
                className="px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                           hover:bg-primary/90 transition-colors ml-4"
              >
                I'm Ready!
              </button>
            </div>
          )}

          {step === 'sound-boxes' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-center text-gray-800">
                Count the sounds
              </h2>
              <button
                onClick={handlePlayAudio}
                className="mx-auto block px-6 py-2 bg-blue-100 text-blue-700 rounded-lg
                           hover:bg-blue-200 transition-colors"
              >
                🔊 Play again
              </button>
              <HintDisplay
                hintLevel={hintLevel}
                targetWord={currentWord.word}
                phonemeCount={currentWord.phonemeCount}
              />
              <SoundBoxes
                targetCount={currentWord.phonemeCount}
                onComplete={handleSoundBoxComplete}
              />
            </div>
          )}

          {step === 'spelling' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-center text-gray-800">
                Spell the word
              </h2>
              <button
                onClick={handlePlayAudio}
                className="mx-auto block px-6 py-2 bg-blue-100 text-blue-700 rounded-lg
                           hover:bg-blue-200 transition-colors"
              >
                🔊 Play again
              </button>
              <HintDisplay
                hintLevel={hintLevel}
                targetWord={currentWord.word}
                phonemeCount={currentWord.phonemeCount}
              />
              <TileBoard
                tiles={tiles}
                targetWord={currentWord.word}
                onSubmit={handleSpellingSubmit}
                mode="tiles"
              />
            </div>
          )}

          {step === 'feedback' && analysis && (
            <div className="space-y-6">
              <FeedbackCard
                analysis={analysis}
                targetWord={currentWord.word}
                onContinue={handleContinue}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
