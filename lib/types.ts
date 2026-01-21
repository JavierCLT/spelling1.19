// Core type definitions for the spelling tutor app

export type SkillId =
  | 'cvc_short_a' | 'cvc_short_e' | 'cvc_short_i' | 'cvc_short_o' | 'cvc_short_u'
  | 'cvce_long_a' | 'cvce_long_i' | 'cvce_long_o' | 'cvce_long_e' | 'cvce_long_u'
  | 'digraph_ch' | 'digraph_sh' | 'digraph_th' | 'digraph_wh'
  | 'blend_st' | 'blend_tr' | 'blend_bl' | 'blend_cr' | 'blend_fl' | 'blend_gr'
  | 'ck_rule'
  | 'vowel_team_ee' | 'vowel_team_ea' | 'vowel_team_ai' | 'vowel_team_oa' | 'vowel_team_ay'
  | 'r_controlled_ar' | 'r_controlled_or' | 'r_controlled_er'
  | 'tricky_word';

export interface WordEntry {
  word: string;
  phonemes: string[]; // ARPAbet phonemes
  phonemeCount: number;
  skills: SkillId[];
  examples: string[]; // Sentences with ___ placeholder for the target word
  tilesHint?: string[]; // Suggested letter tiles to make available
}

export interface PhonemeAlignment {
  phoneme: string;
  grapheme: string;
  match: boolean;
}

export interface AttemptAnalysis {
  exactMatch: boolean;
  normalizedAttempt: string;
  phonemeAlignment: PhonemeAlignment[];
  scorePhonemeCoverage: number; // 0..1, how many phonemes are plausibly represented
  errorTags: string[];
  suggestedMicroLesson: MicroLessonType;
}

export type MicroLessonType =
  | 'sound_box_build'
  | 'minimal_pair'
  | 'choose_pattern'
  | 'ck_rule'
  | 'sight_word';

export interface MasteryRecord {
  word: string;
  interval: number; // days
  nextDue: number; // timestamp
  correctCount: number;
  attempts: number;
  lastHintLevel: number; // 0 = no hints, 4 = showed answer
}

export interface DueItem {
  word: string;
  priority: number; // higher = more urgent
  dueTimestamp: number;
}

export interface HistoryEntry {
  timestamp: number;
  word: string;
  attempt: string;
  correct: boolean;
  hintLevel: number;
  microLessonCompleted: boolean;
}

export interface UserState {
  wordMastery: Record<string, MasteryRecord>;
  skillMastery: Partial<Record<SkillId, number>>; // 0..1 progress
  history: HistoryEntry[];
  dueQueue: DueItem[];
  lastSession: number;
  newWordsIntroduced: number;
}

export interface SessionState {
  mode: 'practice' | 'story';
  itemsCompleted: number;
  startTime: number;
  currentWord?: WordEntry;
  currentAttempt?: string;
  hintLevel: number;
}

export interface MicroLessonPrompt {
  type: MicroLessonType;
  prompts: Array<{
    question: string;
    correctAnswer: string;
    options?: string[];
  }>;
  teachingPoint: string;
}
