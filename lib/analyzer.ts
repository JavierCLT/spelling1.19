// Attempt analyzer - analyzes child's spelling attempts against target words
// Uses dynamic programming to align graphemes to phonemes

import { AttemptAnalysis, PhonemeAlignment, WordEntry, MicroLessonType } from './types';
import { tokenizeIntoGraphemes, canRepresent, normalizePhoneme } from './graphemePhonemeMap';

interface DPCell {
  cost: number;
  phonemeIndex: number;
  graphemeIndex: number;
  graphemeLength: number; // How many characters consumed from attempt
}

/**
 * Main analyzer function - analyzes a child's spelling attempt
 */
export function analyzeAttempt(targetWord: WordEntry, attempt: string): AttemptAnalysis {
  const normalized = attempt.toLowerCase().replace(/[^a-z]/g, '');

  // Exact match check
  if (normalized === targetWord.word.toLowerCase()) {
    return {
      exactMatch: true,
      normalizedAttempt: normalized,
      phonemeAlignment: targetWord.phonemes.map(p => ({
        phoneme: p,
        grapheme: '',
        match: true,
      })),
      scorePhonemeCoverage: 1.0,
      errorTags: [],
      suggestedMicroLesson: 'sound_box_build',
    };
  }

  // Run DP alignment
  const alignment = alignGraphemesToPhonemes(targetWord.phonemes, normalized);

  // Calculate coverage score
  const matchedPhonemes = alignment.filter(a => a.match).length;
  const coverage = matchedPhonemes / targetWord.phonemes.length;

  // Tag errors
  const errorTags = tagErrors(targetWord, normalized, alignment);

  // Suggest micro-lesson
  const lesson = suggestMicroLesson(targetWord, errorTags, coverage);

  return {
    exactMatch: false,
    normalizedAttempt: normalized,
    phonemeAlignment: alignment,
    scorePhonemeCoverage: coverage,
    errorTags,
    suggestedMicroLesson: lesson,
  };
}

/**
 * Dynamic programming alignment of graphemes to phonemes
 */
function alignGraphemesToPhonemes(phonemes: string[], attempt: string): PhonemeAlignment[] {
  const normalizedPhonemes = phonemes.map(normalizePhoneme);
  const n = normalizedPhonemes.length;
  const m = attempt.length;

  // DP table: dp[i][j] = min cost to match first i phonemes using first j characters
  const dp: DPCell[][] = Array(n + 1).fill(null).map(() =>
    Array(m + 1).fill(null).map(() => ({
      cost: Infinity,
      phonemeIndex: -1,
      graphemeIndex: -1,
      graphemeLength: 0,
    }))
  );

  // Base case
  dp[0][0] = { cost: 0, phonemeIndex: 0, graphemeIndex: 0, graphemeLength: 0 };

  // Fill DP table
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      if (dp[i][j].cost === Infinity) continue;

      // Option 1: Skip phoneme (deletion cost)
      if (i < n) {
        const deleteCost = dp[i][j].cost + 2.0;
        if (deleteCost < dp[i + 1][j].cost) {
          dp[i + 1][j] = {
            cost: deleteCost,
            phonemeIndex: i,
            graphemeIndex: j,
            graphemeLength: 0,
          };
        }
      }

      // Option 2: Skip grapheme character (insertion cost)
      if (j < m) {
        const insertCost = dp[i][j].cost + 1.5;
        if (insertCost < dp[i][j + 1].cost) {
          dp[i][j + 1] = {
            cost: insertCost,
            phonemeIndex: i,
            graphemeIndex: j,
            graphemeLength: 0,
          };
        }
      }

      // Option 3: Match phoneme with grapheme (1-3 characters)
      if (i < n) {
        for (let len = 1; len <= Math.min(3, m - j); len++) {
          const grapheme = attempt.substring(j, j + len);
          const phoneme = normalizedPhonemes[i];

          const canMatch = canRepresent(grapheme, phoneme);
          const matchCost = canMatch ? 0.0 : 1.0;
          const totalCost = dp[i][j].cost + matchCost;

          if (totalCost < dp[i + 1][j + len].cost) {
            dp[i + 1][j + len] = {
              cost: totalCost,
              phonemeIndex: i,
              graphemeIndex: j,
              graphemeLength: len,
            };
          }
        }
      }
    }
  }

  // Backtrack to find best alignment
  let bestJ = 0;
  let bestCost = Infinity;
  for (let j = 0; j <= m; j++) {
    if (dp[n][j].cost < bestCost) {
      bestCost = dp[n][j].cost;
      bestJ = j;
    }
  }

  // Build alignment from backtrack
  const alignment: PhonemeAlignment[] = [];
  let i = n;
  let j = bestJ;

  while (i > 0) {
    const cell = dp[i][j];
    const phoneme = phonemes[cell.phonemeIndex];

    if (cell.graphemeLength > 0) {
      const grapheme = attempt.substring(cell.graphemeIndex, cell.graphemeIndex + cell.graphemeLength);
      const match = canRepresent(grapheme, normalizePhoneme(phoneme));
      alignment.unshift({
        phoneme,
        grapheme,
        match,
      });
      i = cell.phonemeIndex;
      j = cell.graphemeIndex;
    } else if (cell.graphemeIndex === j) {
      // Phoneme was deleted
      alignment.unshift({
        phoneme,
        grapheme: '',
        match: false,
      });
      i = cell.phonemeIndex;
    } else {
      // Grapheme was inserted - skip back
      j = cell.graphemeIndex;
    }
  }

  return alignment;
}

/**
 * Tag errors in the attempt
 */
function tagErrors(targetWord: WordEntry, attempt: string, alignment: PhonemeAlignment[]): string[] {
  const tags: string[] = [];
  const target = targetWord.word.toLowerCase();

  // Check for missing silent e
  if (target.match(/[aeiou].e$/) && !attempt.match(/e$/)) {
    tags.push('missing_silent_e');
  }

  // Check for ck rule (should use 'ck' after short vowel)
  if (target.includes('ck') && !attempt.includes('ck')) {
    tags.push('ck_rule_missing');
  }

  // Check for digraph issues
  const digraphs = ['ch', 'sh', 'th', 'wh'];
  for (const digraph of digraphs) {
    if (target.includes(digraph) && !attempt.includes(digraph)) {
      tags.push('digraph_missing');
      break;
    }
  }

  // Check for vowel pattern confusion
  const vowelTeams = ['ee', 'ea', 'ai', 'ay', 'oa', 'ow'];
  const targetHasTeam = vowelTeams.some(vt => target.includes(vt));
  const attemptHasTeam = vowelTeams.some(vt => attempt.includes(vt));
  if (targetHasTeam !== attemptHasTeam) {
    tags.push('vowel_pattern_confusion');
  }

  // Check if it's a tricky word
  if (targetWord.skills.includes('tricky_word')) {
    tags.push('tricky_word');
  }

  // Check for blend issues
  const blends = ['st', 'tr', 'bl', 'cr', 'fl', 'gr'];
  for (const blend of blends) {
    if (target.includes(blend) && !attempt.includes(blend)) {
      tags.push('blend_issue');
      break;
    }
  }

  // If no specific error found
  if (tags.length === 0) {
    tags.push('unknown');
  }

  return tags;
}

/**
 * Suggest appropriate micro-lesson based on error analysis
 */
function suggestMicroLesson(
  targetWord: WordEntry,
  errorTags: string[],
  coverage: number
): MicroLessonType {
  // Tricky words need sight word practice
  if (errorTags.includes('tricky_word')) {
    return 'sight_word';
  }

  // Silent e issues -> minimal pair lesson
  if (errorTags.includes('missing_silent_e')) {
    return 'minimal_pair';
  }

  // ck rule issues
  if (errorTags.includes('ck_rule_missing')) {
    return 'ck_rule';
  }

  // Vowel pattern confusion
  if (errorTags.includes('vowel_pattern_confusion')) {
    return 'choose_pattern';
  }

  // Default: sound box + build
  return 'sound_box_build';
}

/**
 * Simple edit distance for fallback comparison
 */
export function editDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,    // deletion
          dp[i][j - 1] + 1,    // insertion
          dp[i - 1][j - 1] + 1 // substitution
        );
      }
    }
  }

  return dp[m][n];
}
