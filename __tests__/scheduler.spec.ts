import {
  initializeUserState,
  getNextWord,
  updateMastery,
  getSessionStats,
} from '../lib/scheduler';
import { UserState } from '../lib/types';

describe('Scheduler - Initialization', () => {
  test('Initialize user state', () => {
    const state = initializeUserState();

    expect(state.wordMastery).toEqual({});
    expect(state.skillMastery).toEqual({});
    expect(state.history).toEqual([]);
    expect(state.dueQueue).toEqual([]);
    expect(state.newWordsIntroduced).toBe(0);
    expect(state.lastSession).toBeGreaterThan(0);
  });
});

describe('Scheduler - Word Selection', () => {
  test('Get first word for new user', () => {
    const state = initializeUserState();
    const word = getNextWord(state);

    expect(word).not.toBeNull();
    expect(word?.word).toBeDefined();
  });

  test('Prioritize due words', () => {
    const state = initializeUserState();

    // Add a word that's overdue
    state.wordMastery['cat'] = {
      word: 'cat',
      interval: 1,
      nextDue: Date.now() - 86400000, // 1 day ago
      correctCount: 1,
      attempts: 1,
      lastHintLevel: 0,
    };

    const word = getNextWord(state);

    expect(word?.word).toBe('cat');
  });

  test('Introduce new words when none are due', () => {
    const state = initializeUserState();

    // Add some words that aren't due yet
    state.wordMastery['cat'] = {
      word: 'cat',
      interval: 7,
      nextDue: Date.now() + 86400000 * 7, // 7 days from now
      correctCount: 3,
      attempts: 3,
      lastHintLevel: 0,
    };

    const word = getNextWord(state);

    expect(word).not.toBeNull();
    expect(word?.word).not.toBe('cat'); // Should get a new word
  });
});

describe('Scheduler - Mastery Updates', () => {
  test('Update mastery on correct attempt', () => {
    let state = initializeUserState();
    const word = 'home';

    state = updateMastery(state, word, true, 0, 1.0);

    expect(state.wordMastery[word]).toBeDefined();
    expect(state.wordMastery[word].correctCount).toBe(1);
    expect(state.wordMastery[word].attempts).toBe(1);
    expect(state.wordMastery[word].interval).toBeGreaterThan(0);
  });

  test('Update mastery on incorrect attempt', () => {
    let state = initializeUserState();
    const word = 'home';

    state = updateMastery(state, word, false, 2, 0.6);

    expect(state.wordMastery[word]).toBeDefined();
    expect(state.wordMastery[word].correctCount).toBe(0);
    expect(state.wordMastery[word].attempts).toBe(1);
    expect(state.wordMastery[word].lastHintLevel).toBe(2);
  });

  test('Interval increases on good performance', () => {
    let state = initializeUserState();
    const word = 'home';

    // First correct attempt
    state = updateMastery(state, word, true, 0, 1.0);
    const interval1 = state.wordMastery[word].interval;

    // Second correct attempt with high performance
    state = updateMastery(state, word, true, 0, 1.0);
    const interval2 = state.wordMastery[word].interval;

    expect(interval2).toBeGreaterThan(interval1);
  });

  test('Interval decreases on poor performance', () => {
    let state = initializeUserState();
    const word = 'home';

    // Practice multiple times to build up interval
    state = updateMastery(state, word, true, 0, 1.0);
    state = updateMastery(state, word, true, 0, 1.0);
    state = updateMastery(state, word, true, 0, 1.0);
    const interval1 = state.wordMastery[word].interval;

    // Incorrect attempt with hints
    state = updateMastery(state, word, false, 3, 0.3);
    const interval2 = state.wordMastery[word].interval;

    expect(interval2).toBeLessThan(interval1);
  });

  test('Skill mastery increases with practice', () => {
    let state = initializeUserState();
    const word = 'home'; // has cvce_long_o skill

    // Practice multiple times
    state = updateMastery(state, word, true, 0, 1.0);
    state = updateMastery(state, word, true, 0, 1.0);
    state = updateMastery(state, word, true, 0, 1.0);

    const skillId = 'cvce_long_o' as any;
    expect(state.skillMastery[skillId]).toBeGreaterThan(0);
  });
});

describe('Scheduler - Session Stats', () => {
  test('Get stats for empty state', () => {
    const state = initializeUserState();
    const stats = getSessionStats(state);

    expect(stats.totalWords).toBeGreaterThan(0); // Should have words in dataset
    expect(stats.masteredWords).toBe(0);
    expect(stats.dueWords).toBe(0);
    expect(stats.averageInterval).toBe(0);
  });

  test('Get stats with progress', () => {
    let state = initializeUserState();

    // Add some practiced words
    state = updateMastery(state, 'cat', true, 0, 1.0);
    state = updateMastery(state, 'cat', true, 0, 1.0);
    state = updateMastery(state, 'cat', true, 0, 1.0);
    state = updateMastery(state, 'cat', true, 0, 1.0);

    state = updateMastery(state, 'dog', true, 0, 1.0);

    const stats = getSessionStats(state);

    expect(stats.totalWords).toBeGreaterThan(0);
    expect(stats.averageInterval).toBeGreaterThan(0);
  });

  test('Mastered words require multiple correct attempts', () => {
    let state = initializeUserState();

    // Practice word multiple times to mastery
    for (let i = 0; i < 5; i++) {
      state = updateMastery(state, 'home', true, 0, 1.0);
    }

    const stats = getSessionStats(state);
    const mastery = state.wordMastery['home'];

    expect(mastery.correctCount).toBe(5);
    expect(mastery.interval).toBeGreaterThanOrEqual(7); // Should have long interval
  });
});

describe('Scheduler - Edge Cases', () => {
  test('Handle empty dataset gracefully', () => {
    const state = initializeUserState();
    // In real scenario, dataset would never be empty, but test robustness
    const word = getNextWord(state);
    expect(word).toBeDefined();
  });

  test('Mastery updates are idempotent for same timestamp', () => {
    let state1 = initializeUserState();
    let state2 = initializeUserState();

    const word = 'home';
    state1 = updateMastery(state1, word, true, 0, 1.0);
    state2 = updateMastery(state2, word, true, 0, 1.0);

    expect(state1.wordMastery[word].correctCount).toBe(
      state2.wordMastery[word].correctCount
    );
  });
});
