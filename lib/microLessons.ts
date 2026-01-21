// Micro-lesson templates and generation

import { MicroLessonType, MicroLessonPrompt, WordEntry } from './types';

/**
 * Generate micro-lesson prompts based on type and target word
 */
export function generateMicroLesson(
  type: MicroLessonType,
  targetWord: WordEntry
): MicroLessonPrompt {
  switch (type) {
    case 'minimal_pair':
      return generateMinimalPairLesson(targetWord);
    case 'choose_pattern':
      return generateChoosePatternLesson(targetWord);
    case 'ck_rule':
      return generateCkRuleLesson(targetWord);
    case 'sight_word':
      return generateSightWordLesson(targetWord);
    case 'sound_box_build':
    default:
      return generateSoundBoxBuildLesson(targetWord);
  }
}

/**
 * Sound box + build lesson (default)
 */
function generateSoundBoxBuildLesson(targetWord: WordEntry): MicroLessonPrompt {
  return {
    type: 'sound_box_build',
    prompts: [
      {
        question: `How many sounds do you hear in "${targetWord.word}"?`,
        correctAnswer: targetWord.phonemeCount.toString(),
      },
      {
        question: `Now spell "${targetWord.word}" using the letter tiles.`,
        correctAnswer: targetWord.word,
      },
    ],
    teachingPoint: `Great! "${targetWord.word}" has ${targetWord.phonemeCount} sounds and is spelled: ${targetWord.word}`,
  };
}

/**
 * Minimal pair lesson (e.g., hop/hope, kit/kite)
 */
function generateMinimalPairLesson(targetWord: WordEntry): MicroLessonPrompt {
  const pairs: Record<string, string> = {
    'home': 'hop',
    'hope': 'hop',
    'kite': 'kit',
    'made': 'mad',
    'tape': 'tap',
    'cute': 'cut',
    'bone': 'bon',
  };

  const shortWord = pairs[targetWord.word.toLowerCase()] || 'hop';
  const longWord = targetWord.word;

  return {
    type: 'minimal_pair',
    prompts: [
      {
        question: `Which word has a short vowel sound: "${shortWord}" or "${longWord}"?`,
        correctAnswer: shortWord,
        options: [shortWord, longWord],
      },
      {
        question: `What makes the vowel long in "${longWord}"?`,
        correctAnswer: 'silent e',
        options: ['silent e', 'double letter', 'magic c'],
      },
    ],
    teachingPoint: `The silent 'e' at the end makes the vowel say its name! ${shortWord} → ${longWord}`,
  };
}

/**
 * Choose the pattern lesson
 */
function generateChoosePatternLesson(targetWord: WordEntry): MicroLessonPrompt {
  // Find the vowel pattern in the word
  const vowelTeams = ['ee', 'ea', 'ai', 'ay', 'oa', 'ow', 'ou'];
  let pattern = '';
  for (const team of vowelTeams) {
    if (targetWord.word.includes(team)) {
      pattern = team;
      break;
    }
  }

  if (!pattern && targetWord.word.match(/[aeiou].e$/)) {
    pattern = 'silent e';
  }

  const options = pattern === 'silent e'
    ? ['silent e', 'double vowel', 'single vowel']
    : [pattern, 'ee', 'ay'];

  return {
    type: 'choose_pattern',
    prompts: [
      {
        question: `Which pattern do you see in "${targetWord.word}"?`,
        correctAnswer: pattern || 'vowel team',
        options: options,
      },
      {
        question: `Spell "${targetWord.word}" with the pattern you chose.`,
        correctAnswer: targetWord.word,
      },
    ],
    teachingPoint: `Yes! We use "${pattern}" to spell the sound in "${targetWord.word}".`,
  };
}

/**
 * ck rule lesson
 */
function generateCkRuleLesson(targetWord: WordEntry): MicroLessonPrompt {
  return {
    type: 'ck_rule',
    prompts: [
      {
        question: `After a short vowel, we spell /k/ with "ck". Which is correct?`,
        correctAnswer: targetWord.word,
        options: [targetWord.word, targetWord.word.replace('ck', 'k')],
      },
      {
        question: `Spell another word with "ck": Does "duck" use "ck" or just "k"?`,
        correctAnswer: 'ck',
        options: ['ck', 'k'],
      },
    ],
    teachingPoint: `After short vowels, we use "ck" not just "k". Remember: duck, back, pick!`,
  };
}

/**
 * Sight word lesson
 */
function generateSightWordLesson(targetWord: WordEntry): MicroLessonPrompt {
  return {
    type: 'sight_word',
    prompts: [
      {
        question: `"${targetWord.word}" is a tricky word. Look at it carefully.`,
        correctAnswer: targetWord.word,
      },
      {
        question: `Close your eyes and picture it. Now spell it!`,
        correctAnswer: targetWord.word,
      },
      {
        question: `One more time: spell "${targetWord.word}"`,
        correctAnswer: targetWord.word,
      },
    ],
    teachingPoint: `"${targetWord.word}" doesn't follow the usual rules. You just have to remember it!`,
  };
}
