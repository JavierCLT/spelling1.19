'use client';

import { useState } from 'react';

interface SoundBoxesProps {
  targetCount: number;
  onComplete: (count: number) => void;
  disabled?: boolean;
}

export default function SoundBoxes({ targetCount, onComplete, disabled = false }: SoundBoxesProps) {
  const [selected, setSelected] = useState<number>(0);

  const handleBoxClick = (index: number) => {
    if (disabled) return;
    const newCount = index + 1;
    setSelected(newCount);
  };

  const handleSubmit = () => {
    if (selected > 0 && !disabled) {
      onComplete(selected);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6">
      <p className="text-lg text-gray-700 text-center">
        Tap the boxes to count the sounds
      </p>

      <div className="flex flex-wrap gap-3 justify-center">
        {Array.from({ length: Math.max(6, targetCount + 2) }).map((_, index) => (
          <button
            key={index}
            onClick={() => handleBoxClick(index)}
            disabled={disabled}
            className={`w-16 h-16 rounded-lg border-4 transition-all ${
              index < selected
                ? 'bg-primary border-primary text-white'
                : 'bg-white border-gray-300 hover:border-primary'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            aria-label={`Sound box ${index + 1}`}
          >
            {index < selected && (
              <span className="text-2xl font-bold">{index + 1}</span>
            )}
          </button>
        ))}
      </div>

      <button
        onClick={handleSubmit}
        disabled={selected === 0 || disabled}
        className="px-8 py-3 bg-primary text-white rounded-lg font-semibold text-lg
                   hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed
                   transition-colors"
      >
        Submit ({selected} sounds)
      </button>
    </div>
  );
}
