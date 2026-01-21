// Adaptive scheduler with spaced repetition
// Manages which words to present next based on mastery and due dates

import { UserState, MasteryRecord, DueItem, WordEntry, SkillId } from './types';
import wordsData from '@/data/words.json';

const INITIAL_INTERVAL = 1; // days
const MAX_INTERVAL = 30; // days
const NEW_WORDS_PER_SESSION = 3;

/**
 * Initialize user state if empty
 */
export function initializeUserState(): UserState {
  return {
    wordMastery: {},
    skillMastery: {},
    history: [],
    dueQueue: [],
    lastSession: Date.now(),
    newWordsIntroduced: 0,
  };
}

/**
 * Get the next word to practice
 */
export function getNextWord(state: UserState): WordEntry | null {
  const words = wordsData as WordEntry[];
  const now = Date.now();

  // Step 1: Check for due words (review)
  const dueWords = words.filter(word => {
    const mastery = state.wordMastery[word.word];
    if (!mastery) return false;
    return mastery.nextDue <= now;
  });

  if (dueWords.length > 0) {
    // Sort by priority (most overdue first)
    dueWords.sort((a, b) => {
      const masteryA = state.wordMastery[a.word];
      const masteryB = state.wordMastery[b.word];
      return masteryA.nextDue - masteryB.nextDue;
    });
    return dueWords[0];
  }

  // Step 2: Introduce new words (if not too many in current session)
  const sessionStart = state.lastSession;
  const newWordsThisSession = state.history.filter(h =>
    h.timestamp >= sessionStart &&
    !state.wordMastery[h.word]
  ).length;

  if (newWordsThisSession < NEW_WORDS_PER_SESSION) {
    // Find words not yet introduced
    const unseenWords = words.filter(word => !state.wordMastery[word.word]);

    if (unseenWords.length > 0) {
      // Prioritize by skills that need work
      const prioritized = prioritizeNewWords(unseenWords, state);
      return prioritized[0] || unseenWords[0];
    }
  }

  // Step 3: If all words are known and none are due, pick the soonest due
  const knownWords = words.filter(word => state.wordMastery[word.word]);
  if (knownWords.length > 0) {
    knownWords.sort((a, b) => {
      const masteryA = state.wordMastery[a.word];
      const masteryB = state.wordMastery[b.word];
      return masteryA.nextDue - masteryB.nextDue;
    });
    return knownWords[0];
  }

  return null;
}

/**
 * Prioritize new words by skills that need work
 */
function prioritizeNewWords(words: WordEntry[], state: UserState): WordEntry[] {
  return words.sort((a, b) => {
    // Prioritize words that teach skills we haven't mastered
    const aSkillScore = a.skills.reduce((sum, skill) => {
      return sum + (1 - (state.skillMastery[skill] || 0));
    }, 0);

    const bSkillScore = b.skills.reduce((sum, skill) => {
      return sum + (1 - (state.skillMastery[skill] || 0));
    }, 0);

    return bSkillScore - aSkillScore;
  });
}

/**
 * Update mastery after an attempt
 */
export function updateMastery(
  state: UserState,
  word: string,
  correct: boolean,
  hintLevel: number,
  coverage: number
): UserState {
  const newState = { ...state };
  const existing = newState.wordMastery[word];

  // Calculate performance score (0..1)
  // Lower hint level and higher coverage = better
  const performanceScore = correct ? (1.0 - hintLevel * 0.2) * coverage : coverage * 0.5;

  if (!existing) {
    // New word
    newState.wordMastery[word] = {
      word,
      interval: INITIAL_INTERVAL,
      nextDue: Date.now() + INITIAL_INTERVAL * 24 * 60 * 60 * 1000,
      correctCount: correct ? 1 : 0,
      attempts: 1,
      lastHintLevel: hintLevel,
    };
  } else {
    // Update existing
    const newInterval = calculateNewInterval(
      existing.interval,
      performanceScore,
      correct
    );

    newState.wordMastery[word] = {
      ...existing,
      interval: newInterval,
      nextDue: Date.now() + newInterval * 24 * 60 * 60 * 1000,
      correctCount: existing.correctCount + (correct ? 1 : 0),
      attempts: existing.attempts + 1,
      lastHintLevel: hintLevel,
    };
  }

  // Update skill mastery
  const wordEntry = (wordsData as WordEntry[]).find(w => w.word === word);
  if (wordEntry) {
    wordEntry.skills.forEach(skill => {
      const currentMastery = newState.skillMastery[skill] || 0;
      // Gradual increase in skill mastery based on performance
      const delta = performanceScore * 0.1;
      newState.skillMastery[skill] = Math.min(1.0, currentMastery + delta);
    });
  }

  return newState;
}

/**
 * Calculate new interval using SM-2 inspired algorithm
 */
function calculateNewInterval(
  currentInterval: number,
  performanceScore: number,
  correct: boolean
): number {
  if (!correct || performanceScore < 0.4) {
    // Reset on poor performance
    return Math.max(INITIAL_INTERVAL, currentInterval * 0.5);
  }

  // Increase interval based on performance
  let multiplier = 1.5;
  if (performanceScore > 0.9) {
    multiplier = 2.5;
  } else if (performanceScore > 0.7) {
    multiplier = 2.0;
  }

  const newInterval = Math.min(MAX_INTERVAL, currentInterval * multiplier);
  return Math.round(newInterval);
}

/**
 * Get session summary statistics
 */
export function getSessionStats(state: UserState): {
  totalWords: number;
  masteredWords: number;
  dueWords: number;
  averageInterval: number;
} {
  const words = wordsData as WordEntry[];
  const now = Date.now();

  const totalWords = words.length;
  const masteredWords = Object.values(state.wordMastery).filter(
    m => m.correctCount >= 3 && m.interval >= 7
  ).length;

  const dueWords = Object.values(state.wordMastery).filter(
    m => m.nextDue <= now
  ).length;

  const intervals = Object.values(state.wordMastery).map(m => m.interval);
  const averageInterval = intervals.length > 0
    ? intervals.reduce((a, b) => a + b, 0) / intervals.length
    : 0;

  return {
    totalWords,
    masteredWords,
    dueWords,
    averageInterval: Math.round(averageInterval * 10) / 10,
  };
}

/**
 * Find words for story mode correction
 */
export function findCorrectableWords(
  storyWords: string[],
  state: UserState
): Array<{ misspelled: string; suggested: WordEntry; distance: number }> {
  const words = wordsData as WordEntry[];
  const corrections: Array<{ misspelled: string; suggested: WordEntry; distance: number }> = [];

  for (const word of storyWords) {
    const normalized = word.toLowerCase().replace(/[^a-z]/g, '');
    if (normalized.length < 2) continue;

    // Check if word exists in dataset
    const exactMatch = words.find(w => w.word.toLowerCase() === normalized);
    if (exactMatch) continue; // Word is correct

    // Find close matches
    const candidates = words
      .map(w => ({
        word: w,
        distance: levenshteinDistance(normalized, w.word.toLowerCase()),
      }))
      .filter(c => c.distance <= 3 && c.distance > 0)
      .sort((a, b) => a.distance - b.distance);

    if (candidates.length > 0) {
      corrections.push({
        misspelled: word,
        suggested: candidates[0].word,
        distance: candidates[0].distance,
      });
    }
  }

  // Select top 2 most teachable corrections
  const prioritized = prioritizeCorrections(corrections, state);
  return prioritized.slice(0, 2);
}

/**
 * Prioritize corrections by teaching value
 */
function prioritizeCorrections(
  corrections: Array<{ misspelled: string; suggested: WordEntry; distance: number }>,
  state: UserState
): Array<{ misspelled: string; suggested: WordEntry; distance: number }> {
  return corrections.sort((a, b) => {
    // Prioritize by:
    // 1. Skills not yet mastered
    // 2. Words not yet seen
    // 3. Lower edit distance

    const aSkillValue = a.suggested.skills.reduce((sum, skill) => {
      return sum + (1 - (state.skillMastery[skill] || 0));
    }, 0);

    const bSkillValue = b.suggested.skills.reduce((sum, skill) => {
      return sum + (1 - (state.skillMastery[skill] || 0));
    }, 0);

    if (Math.abs(aSkillValue - bSkillValue) > 0.5) {
      return bSkillValue - aSkillValue;
    }

    const aIsSeen = !!state.wordMastery[a.suggested.word];
    const bIsSeen = !!state.wordMastery[b.suggested.word];

    if (aIsSeen !== bIsSeen) {
      return aIsSeen ? 1 : -1;
    }

    return a.distance - b.distance;
  });
}

/**
 * Levenshtein distance
 */
function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;

  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[m][n];
}
