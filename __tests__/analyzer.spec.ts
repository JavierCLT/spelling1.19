import { analyzeAttempt, editDistance } from '../lib/analyzer';
import { WordEntry } from '../lib/types';

// Test data - real kid spelling examples from the prompt
const testWords: WordEntry[] = [
  {
    word: 'first',
    phonemes: ['F', 'ER', 'S', 'T'],
    phonemeCount: 4,
    skills: ['r_controlled_er', 'blend_st'],
    examples: ['___ we ate, then we played.'],
  },
  {
    word: 'store',
    phonemes: ['S', 'T', 'AO', 'R'],
    phonemeCount: 4,
    skills: ['blend_st', 'r_controlled_or'],
    examples: ['We went to the ___.'],
  },
  {
    word: 'chicken',
    phonemes: ['CH', 'IH', 'K', 'AH', 'N'],
    phonemeCount: 5,
    skills: ['digraph_ch', 'ck_rule'],
    examples: ['We had ___ for dinner.'],
  },
  {
    word: 'carrots',
    phonemes: ['K', 'AE', 'R', 'AH', 'T', 'S'],
    phonemeCount: 6,
    skills: ['r_controlled_ar'],
    examples: ['Orange ___ are healthy.'],
  },
  {
    word: 'onions',
    phonemes: ['AH', 'N', 'Y', 'AH', 'N', 'Z'],
    phonemeCount: 6,
    skills: ['cvc_short_u'],
    examples: ['Cut the ___.'],
  },
  {
    word: 'home',
    phonemes: ['HH', 'OW', 'M'],
    phonemeCount: 3,
    skills: ['cvce_long_o'],
    examples: ['They went ___.'],
  },
  {
    word: 'went',
    phonemes: ['W', 'EH', 'N', 'T'],
    phonemeCount: 4,
    skills: ['cvc_short_e'],
    examples: ['We ___ to the park.'],
  },
  {
    word: 'bought',
    phonemes: ['B', 'AO', 'T'],
    phonemeCount: 3,
    skills: ['tricky_word'],
    examples: ['They ___ food.'],
  },
];

describe('Analyzer - Real Kid Examples', () => {
  test('Ferst → first (phonetically plausible)', () => {
    const word = testWords.find(w => w.word === 'first')!;
    const result = analyzeAttempt(word, 'Ferst');

    expect(result.exactMatch).toBe(false);
    expect(result.scorePhonemeCoverage).toBeGreaterThan(0.6);
    expect(result.normalizedAttempt).toBe('ferst');
  });

  test('tu → to (common tricky word)', () => {
    const word: WordEntry = {
      word: 'to',
      phonemes: ['T', 'UW'],
      phonemeCount: 2,
      skills: ['tricky_word'],
      examples: ['Go ___ school.'],
    };
    const result = analyzeAttempt(word, 'tu');

    expect(result.exactMatch).toBe(false);
    expect(result.errorTags).toContain('tricky_word');
  });

  test('Stor → store (missing silent e)', () => {
    const word = testWords.find(w => w.word === 'store')!;
    const result = analyzeAttempt(word, 'Stor');

    expect(result.exactMatch).toBe(false);
    expect(result.scorePhonemeCoverage).toBeGreaterThan(0.7);
    expect(result.errorTags).toContain('missing_silent_e');
  });

  test('bot → bought (tricky word)', () => {
    const word = testWords.find(w => w.word === 'bought')!;
    const result = analyzeAttempt(word, 'bot');

    expect(result.exactMatch).toBe(false);
    expect(result.errorTags).toContain('tricky_word');
  });

  test('Chicin → chicken (missing ck)', () => {
    const word = testWords.find(w => w.word === 'chicken')!;
    const result = analyzeAttempt(word, 'Chicin');

    expect(result.exactMatch).toBe(false);
    expect(result.errorTags).toContain('ck_rule_missing');
  });

  test('Ceret → carrots (phonetically creative)', () => {
    const word = testWords.find(w => w.word === 'carrots')!;
    const result = analyzeAttempt(word, 'Ceret');

    expect(result.exactMatch).toBe(false);
    expect(result.scorePhonemeCoverage).toBeGreaterThan(0.4);
  });

  test('unions → onions (close attempt)', () => {
    const word = testWords.find(w => w.word === 'onions')!;
    const result = analyzeAttempt(word, 'unions');

    expect(result.exactMatch).toBe(false);
  });

  test('houm → home (missing silent e)', () => {
    const word = testWords.find(w => w.word === 'home')!;
    const result = analyzeAttempt(word, 'houm');

    expect(result.exactMatch).toBe(false);
    expect(result.errorTags).toContain('missing_silent_e');
  });

  test('Exact match: home → home', () => {
    const word = testWords.find(w => w.word === 'home')!;
    const result = analyzeAttempt(word, 'home');

    expect(result.exactMatch).toBe(true);
    expect(result.scorePhonemeCoverage).toBe(1.0);
    expect(result.errorTags).toHaveLength(0);
  });
});

describe('Edit Distance', () => {
  test('Identical strings', () => {
    expect(editDistance('cat', 'cat')).toBe(0);
  });

  test('One substitution', () => {
    expect(editDistance('cat', 'bat')).toBe(1);
  });

  test('One insertion', () => {
    expect(editDistance('cat', 'cats')).toBe(1);
  });

  test('One deletion', () => {
    expect(editDistance('cats', 'cat')).toBe(1);
  });

  test('Multiple operations', () => {
    expect(editDistance('kitten', 'sitting')).toBe(3);
  });
});

describe('Analyzer - Edge Cases', () => {
  test('Empty attempt', () => {
    const word = testWords.find(w => w.word === 'home')!;
    const result = analyzeAttempt(word, '');

    expect(result.exactMatch).toBe(false);
    expect(result.normalizedAttempt).toBe('');
  });

  test('Case insensitive', () => {
    const word = testWords.find(w => w.word === 'home')!;
    const result1 = analyzeAttempt(word, 'HOME');
    const result2 = analyzeAttempt(word, 'Home');
    const result3 = analyzeAttempt(word, 'home');

    expect(result1.exactMatch).toBe(true);
    expect(result2.exactMatch).toBe(true);
    expect(result3.exactMatch).toBe(true);
  });

  test('Punctuation ignored', () => {
    const word = testWords.find(w => w.word === 'home')!;
    const result = analyzeAttempt(word, 'home!');

    expect(result.exactMatch).toBe(true);
  });
});
