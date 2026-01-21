// Mapping from common graphemes (spelling patterns) to possible phonemes (sounds)
// Uses ARPAbet notation for phonemes

export interface GraphemeMapping {
  grapheme: string;
  phonemes: string[]; // Possible phoneme representations
  priority: number; // Higher = more common/preferred
}

// Common grapheme-to-phoneme mappings for English
export const GRAPHEME_PHONEME_MAP: GraphemeMapping[] = [
  // Digraphs - check these first (longer matches)
  { grapheme: 'ch', phonemes: ['CH'], priority: 10 },
  { grapheme: 'sh', phonemes: ['SH'], priority: 10 },
  { grapheme: 'th', phonemes: ['TH', 'DH'], priority: 10 },
  { grapheme: 'wh', phonemes: ['W', 'HW'], priority: 10 },
  { grapheme: 'ph', phonemes: ['F'], priority: 10 },
  { grapheme: 'ck', phonemes: ['K'], priority: 10 },
  { grapheme: 'ng', phonemes: ['NG'], priority: 10 },

  // Vowel teams
  { grapheme: 'ee', phonemes: ['IY'], priority: 9 },
  { grapheme: 'ea', phonemes: ['IY', 'EH'], priority: 9 },
  { grapheme: 'ai', phonemes: ['EY'], priority: 9 },
  { grapheme: 'ay', phonemes: ['EY'], priority: 9 },
  { grapheme: 'oa', phonemes: ['OW'], priority: 9 },
  { grapheme: 'ow', phonemes: ['OW', 'AW'], priority: 9 },
  { grapheme: 'ou', phonemes: ['AW', 'UW'], priority: 9 },
  { grapheme: 'oo', phonemes: ['UW', 'UH'], priority: 9 },
  { grapheme: 'oi', phonemes: ['OY'], priority: 9 },
  { grapheme: 'oy', phonemes: ['OY'], priority: 9 },

  // R-controlled vowels
  { grapheme: 'ar', phonemes: ['AA R', 'ER'], priority: 9 },
  { grapheme: 'or', phonemes: ['AO R'], priority: 9 },
  { grapheme: 'er', phonemes: ['ER'], priority: 9 },
  { grapheme: 'ir', phonemes: ['ER'], priority: 9 },
  { grapheme: 'ur', phonemes: ['ER'], priority: 9 },

  // Silent e patterns (context-dependent)
  { grapheme: 'a_e', phonemes: ['EY'], priority: 8 },
  { grapheme: 'i_e', phonemes: ['AY'], priority: 8 },
  { grapheme: 'o_e', phonemes: ['OW'], priority: 8 },
  { grapheme: 'u_e', phonemes: ['UW', 'Y UW'], priority: 8 },
  { grapheme: 'e_e', phonemes: ['IY'], priority: 8 },

  // Single vowels - short
  { grapheme: 'a', phonemes: ['AE', 'AH', 'EY'], priority: 5 },
  { grapheme: 'e', phonemes: ['EH', 'IY', 'AH'], priority: 5 },
  { grapheme: 'i', phonemes: ['IH', 'AY'], priority: 5 },
  { grapheme: 'o', phonemes: ['AA', 'OW', 'AH'], priority: 5 },
  { grapheme: 'u', phonemes: ['AH', 'UW', 'UH'], priority: 5 },

  // Consonants
  { grapheme: 'b', phonemes: ['B'], priority: 7 },
  { grapheme: 'c', phonemes: ['K', 'S'], priority: 7 },
  { grapheme: 'd', phonemes: ['D'], priority: 7 },
  { grapheme: 'f', phonemes: ['F'], priority: 7 },
  { grapheme: 'g', phonemes: ['G', 'JH'], priority: 7 },
  { grapheme: 'h', phonemes: ['HH'], priority: 7 },
  { grapheme: 'j', phonemes: ['JH'], priority: 7 },
  { grapheme: 'k', phonemes: ['K'], priority: 7 },
  { grapheme: 'l', phonemes: ['L'], priority: 7 },
  { grapheme: 'm', phonemes: ['M'], priority: 7 },
  { grapheme: 'n', phonemes: ['N'], priority: 7 },
  { grapheme: 'p', phonemes: ['P'], priority: 7 },
  { grapheme: 'q', phonemes: ['K W'], priority: 7 },
  { grapheme: 'r', phonemes: ['R'], priority: 7 },
  { grapheme: 's', phonemes: ['S', 'Z'], priority: 7 },
  { grapheme: 't', phonemes: ['T'], priority: 7 },
  { grapheme: 'v', phonemes: ['V'], priority: 7 },
  { grapheme: 'w', phonemes: ['W'], priority: 7 },
  { grapheme: 'x', phonemes: ['K S'], priority: 7 },
  { grapheme: 'y', phonemes: ['Y', 'IY', 'IH', 'AY'], priority: 7 },
  { grapheme: 'z', phonemes: ['Z'], priority: 7 },
];

// Build a lookup map for faster access
export const graphemeMap = new Map<string, string[]>();
GRAPHEME_PHONEME_MAP.forEach(mapping => {
  graphemeMap.set(mapping.grapheme, mapping.phonemes);
});

/**
 * Get possible phonemes for a grapheme
 */
export function getPossiblePhonemes(grapheme: string): string[] {
  return graphemeMap.get(grapheme.toLowerCase()) || [];
}

/**
 * Check if a grapheme could represent a phoneme
 */
export function canRepresent(grapheme: string, phoneme: string): boolean {
  const possible = getPossiblePhonemes(grapheme);
  // Handle multi-phoneme cases (like 'x' -> 'K S')
  return possible.some(p => {
    if (p.includes(' ')) {
      // Multi-phoneme grapheme
      const phonemes = p.split(' ');
      return phonemes.includes(phoneme);
    }
    return p === phoneme;
  });
}

/**
 * Tokenize attempt string into possible grapheme chunks
 * Returns all possible ways to split the string into graphemes (greedy longest-first)
 */
export function tokenizeIntoGraphemes(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[^a-z]/g, '');
  const graphemes: string[] = [];
  let i = 0;

  while (i < normalized.length) {
    // Try to match longest grapheme first (up to 3 characters)
    let matched = false;
    for (let len = Math.min(3, normalized.length - i); len >= 1; len--) {
      const chunk = normalized.substring(i, i + len);
      if (graphemeMap.has(chunk)) {
        graphemes.push(chunk);
        i += len;
        matched = true;
        break;
      }
    }

    // If no known grapheme matched, take single character
    if (!matched) {
      graphemes.push(normalized[i]);
      i++;
    }
  }

  return graphemes;
}

/**
 * Normalize phoneme for comparison (remove stress markers, etc.)
 */
export function normalizePhoneme(phoneme: string): string {
  return phoneme.replace(/[0-9]/g, '').trim();
}
