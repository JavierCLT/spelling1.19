'use client';

import { useState } from 'react';

interface TileBoardProps {
  tiles: string[];
  targetWord: string;
  onSubmit: (attempt: string) => void;
  disabled?: boolean;
  mode?: 'tiles' | 'input';
}

export default function TileBoard({
  tiles,
  targetWord,
  onSubmit,
  disabled = false,
  mode = 'tiles',
}: TileBoardProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');

  const handleTileClick = (tile: string) => {
    if (disabled) return;
    setSelected([...selected, tile]);
  };

  const handleBackspace = () => {
    if (disabled) return;
    setSelected(selected.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled) return;
    setSelected([]);
    setInputValue('');
  };

  const handleSubmit = () => {
    if (disabled) return;
    const attempt = mode === 'input' ? inputValue : selected.join('');
    if (attempt.length > 0) {
      onSubmit(attempt);
    }
  };

  if (mode === 'input') {
    return (
      <div className="flex flex-col items-center space-y-4">
        <p className="text-lg text-gray-700 text-center">
          Type the word you heard:
        </p>
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
          disabled={disabled}
          className="px-4 py-3 text-2xl text-center border-4 border-gray-300 rounded-lg
                     focus:border-primary focus:outline-none w-full max-w-md"
          placeholder="Type here..."
          autoFocus
        />
        <div className="flex gap-3">
          <button
            onClick={handleClear}
            disabled={disabled || inputValue.length === 0}
            className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold
                       hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Clear
          </button>
          <button
            onClick={handleSubmit}
            disabled={disabled || inputValue.length === 0}
            className="px-8 py-2 bg-primary text-white rounded-lg font-semibold
                       hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Submit
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-6">
      <div className="min-h-16 flex items-center justify-center p-4 bg-gray-100 rounded-lg border-4 border-gray-300 w-full max-w-2xl">
        {selected.length === 0 ? (
          <span className="text-gray-400 text-xl">Build your word here...</span>
        ) : (
          <div className="flex flex-wrap gap-2 justify-center">
            {selected.map((tile, index) => (
              <span
                key={index}
                className="px-3 py-2 bg-primary text-white rounded-lg text-xl font-bold"
              >
                {tile}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 justify-center max-w-2xl">
        {tiles.map((tile, index) => (
          <button
            key={`${tile}-${index}`}
            onClick={() => handleTileClick(tile)}
            disabled={disabled}
            className="px-4 py-3 bg-white border-4 border-gray-300 rounded-lg text-xl font-bold
                       hover:border-primary hover:bg-primary/10 transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {tile}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleBackspace}
          disabled={disabled || selected.length === 0}
          className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold
                     hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ← Backspace
        </button>
        <button
          onClick={handleClear}
          disabled={disabled || selected.length === 0}
          className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold
                     hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Clear
        </button>
        <button
          onClick={handleSubmit}
          disabled={disabled || selected.length === 0}
          className="px-8 py-2 bg-primary text-white rounded-lg font-semibold text-lg
                     hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Check Spelling
        </button>
      </div>
    </div>
  );
}
