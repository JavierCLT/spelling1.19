'use client';

interface HintDisplayProps {
  hintLevel: number;
  targetWord: string;
  phonemeCount: number;
}

export default function HintDisplay({ hintLevel, targetWord, phonemeCount }: HintDisplayProps) {
  if (hintLevel === 0) return null;

  const getHintText = () => {
    switch (hintLevel) {
      case 1:
        return `💡 Hint: This word has ${phonemeCount} sounds.`;
      case 2:
        return `💡 Hint: It starts with "${targetWord[0]}".`;
      case 3:
        const blanks = targetWord.split('').map((char, i) =>
          i === 0 || i === targetWord.length - 1 ? char : '_'
        ).join(' ');
        return `💡 Hint: ${blanks}`;
      case 4:
        return `💡 The word is: ${targetWord}`;
      default:
        return null;
    }
  };

  const hintText = getHintText();
  if (!hintText) return null;

  return (
    <div className="p-4 bg-blue-50 border-2 border-blue-300 rounded-lg">
      <p className="text-lg text-blue-900 text-center">{hintText}</p>
    </div>
  );
}
