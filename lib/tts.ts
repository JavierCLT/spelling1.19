// Text-to-speech using Web Speech API

/**
 * Speak text using browser's TTS
 */
export function speak(text: string, rate: number = 0.9): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      console.error('Speech synthesis not supported');
      reject(new Error('Speech synthesis not supported'));
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onend = () => resolve();
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event);
      reject(event);
    };

    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Speak a word slowly with emphasis
 */
export async function speakWord(word: string): Promise<void> {
  await speak(word, 0.8);
}

/**
 * Speak a sentence with a blank
 */
export async function speakSentence(sentence: string, word: string): Promise<void> {
  const fullSentence = sentence.replace('___', word);
  await speak(fullSentence, 0.9);
}

/**
 * Cancel any ongoing speech
 */
export function cancelSpeech(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
