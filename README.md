# Spelling Tutor MVP

An interactive web-based spelling tutor for kindergarten and early elementary students. Uses phoneme-to-grapheme mapping, adaptive feedback, and spaced repetition to help children master spelling.

## Features

### Phase 1: Practice Mode
- **Phoneme Segmentation**: Children count sounds in words using interactive sound boxes
- **Letter Tile Building**: Build words using letter tiles or typing
- **Adaptive Feedback**: Recognizes invented spelling and teaches standard patterns
- **Staircase Hints**: Progressive hints when children are stuck
- **Spaced Repetition**: SM-2 inspired algorithm for optimal review timing

### Phase 2: Story Mode
- **Free Writing**: Children write 2-4 sentence stories
- **Selective Corrections**: App chooses 1-2 teachable corrections (never overwhelming)
- **Micro-Lessons**: Quick focused lessons on specific patterns
- **Child Voice Preservation**: Maintains the child's creative expression

### Core Features
- **150+ Word Dataset**: Curated words covering CVC, CVCe, digraphs, blends, vowel teams, and tricky words
- **Phoneme-Aware Analysis**: DP alignment algorithm that understands invented spelling
- **Offline PWA**: Works offline after first load
- **No Login Required**: All data stored locally (IndexedDB + localStorage)
- **Parent/Teacher View**: Progress tracking and data export

## Tech Stack

- **Framework**: Next.js 14+ with App Router (TypeScript)
- **Styling**: Tailwind CSS
- **Storage**: IndexedDB with localStorage fallback
- **Audio**: Web Speech API (browser TTS)
- **PWA**: Service Worker for offline support
- **Testing**: Jest

## Installation

### Prerequisites
- Node.js 18+ and npm

### Steps

1. **Clone the repository**
```bash
cd spelling1.19
```

2. **Install dependencies**
```bash
npm install
```

3. **Run development server**
```bash
npm run dev
```

4. **Open in browser**
```
http://localhost:3000
```

## Production Build

```bash
npm run build
npm start
```

## Testing

Run tests:
```bash
npm test
```

Watch mode:
```bash
npm run test:watch
```

## Project Structure

```
spelling1.19/
├── app/                    # Next.js app router pages
│   ├── page.tsx           # Home page
│   ├── practice/          # Practice mode
│   ├── story/             # Story mode
│   ├── parent/            # Parent/teacher view
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── SoundBoxes.tsx    # Phoneme counting UI
│   ├── TileBoard.tsx     # Letter tile interface
│   ├── FeedbackCard.tsx  # Feedback display
│   └── ...
├── lib/                   # Core logic
│   ├── types.ts          # TypeScript definitions
│   ├── analyzer.ts       # Attempt analysis (DP alignment)
│   ├── scheduler.ts      # Spaced repetition
│   ├── storage.ts        # IndexedDB wrapper
│   ├── graphemePhonemeMap.ts  # G2P mappings
│   ├── microLessons.ts   # Lesson templates
│   └── tts.ts            # Text-to-speech helper
├── data/
│   └── words.json        # Word dataset (156 words)
├── __tests__/            # Test files
│   ├── analyzer.spec.ts
│   └── scheduler.spec.ts
└── public/               # Static assets
    ├── manifest.json     # PWA manifest
    ├── sw.js            # Service worker
    └── register-sw.js   # SW registration
```

## How It Works

### 1. Word Dataset (`data/words.json`)

Each word entry contains:
- `word`: The target spelling
- `phonemes`: ARPAbet phoneme array (e.g., `["HH", "OW", "M"]` for "home")
- `phonemeCount`: Number of phonemes
- `skills`: Array of skill tags (e.g., `["cvce_long_o"]`)
- `examples`: Child-friendly sentences with blank (`___`)
- `tilesHint`: Suggested letter tiles

### 2. Attempt Analyzer (`lib/analyzer.ts`)

The analyzer uses **dynamic programming alignment** to match child attempts to target phonemes:

- **Tokenization**: Breaks attempt into grapheme chunks (1-3 characters)
- **DP Alignment**: Matches grapheme chunks to phoneme sequence
- **Coverage Score**: Calculates how many phonemes are represented (0..1)
- **Error Tagging**: Classifies errors (missing_silent_e, ck_rule_missing, etc.)
- **Micro-Lesson Selection**: Suggests appropriate teaching intervention

**Example**: `houm` → `home`
- Recognizes: h→HH, ou→OW, m→M
- Tags: `missing_silent_e`
- Coverage: ~0.75 (good attempt!)

### 3. Adaptive Scheduler (`lib/scheduler.ts`)

Implements spaced repetition:
- **New words**: Introduces 3 new words per session
- **Due words**: Prioritized for review
- **Interval calculation**: SM-2 inspired (1, 2, 4, 7, 14, 30 days)
- **Performance factors**: Correctness + hint level + phoneme coverage
- **Skill mastery**: Tracks progress on specific patterns

### 4. Micro-Lessons

Five lesson templates:
1. **Sound Box + Build**: Count sounds, build word
2. **Minimal Pair**: Contrast short/long vowels (hop/hope)
3. **Choose Pattern**: Select correct vowel pattern
4. **CK Rule**: Practice "ck" after short vowels
5. **Sight Word**: Visual memory practice

### 5. Story Mode Correction Selection

When child writes a story:
1. **Tokenize**: Extract words
2. **Find misspellings**: Compare to dataset
3. **Rank by teachability**: Skills not mastered + confidence high
4. **Select top 2**: Never overwhelm
5. **Run micro-lessons**: For each selected word
6. **Apply corrections**: Child chooses to accept

## Adding Words

Edit `data/words.json`:

```json
{
  "word": "moon",
  "phonemes": ["M", "UW", "N"],
  "phonemeCount": 3,
  "skills": ["vowel_team_oo"],
  "examples": [
    "The ___ is bright.",
    "I see the ___ at night."
  ],
  "tilesHint": ["m", "oo", "n"]
}
```

### Phoneme Reference (ARPAbet)

**Vowels**:
- Short: `AE` (cat), `EH` (bed), `IH` (sit), `AA` (hot), `AH` (cup)
- Long: `EY` (cake), `IY` (see), `AY` (kite), `OW` (home), `UW` (moon)
- R-controlled: `AA R` (car), `AO R` (for), `ER` (her)

**Consonants**:
- `B` `D` `F` `G` `HH` `JH` `K` `L` `M` `N` `P` `R` `S` `T` `V` `W` `Y` `Z`
- Digraphs: `CH` `SH` `TH` `DH` `NG`

Full reference: [CMU ARPAbet](http://www.speech.cs.cmu.edu/cgi-bin/cmudict)

## Skill Tags

Available skill IDs:
- **CVC**: `cvc_short_a`, `cvc_short_e`, `cvc_short_i`, `cvc_short_o`, `cvc_short_u`
- **CVCe**: `cvce_long_a`, `cvce_long_i`, `cvce_long_o`, `cvce_long_e`, `cvce_long_u`
- **Digraphs**: `digraph_ch`, `digraph_sh`, `digraph_th`, `digraph_wh`
- **Blends**: `blend_st`, `blend_tr`, `blend_bl`, `blend_cr`, `blend_fl`, `blend_gr`
- **Vowel Teams**: `vowel_team_ee`, `vowel_team_ea`, `vowel_team_ai`, `vowel_team_oa`, `vowel_team_ay`
- **R-controlled**: `r_controlled_ar`, `r_controlled_or`, `r_controlled_er`
- **Rules**: `ck_rule`
- **Special**: `tricky_word`

## PWA / Offline Support

The app works offline after the first visit:

1. **Service Worker** (`public/sw.js`) caches core routes and assets
2. **Manifest** (`public/manifest.json`) enables "Add to Home Screen"
3. **IndexedDB** stores all user progress locally

To test offline:
1. Open app in browser
2. Navigate to all pages (practice, story, parent)
3. Open DevTools → Network → Set to "Offline"
4. Reload page - should still work!

## Data Privacy

- **No server communication**: All data stays on device
- **IndexedDB storage**: Persistent across sessions
- **Export feature**: Parent can backup data (JSON)
- **Reset option**: Clear all progress

## Browser Support

- **Recommended**: Chrome, Edge, Safari (latest)
- **Required features**:
  - IndexedDB
  - Web Speech API (for audio)
  - Service Workers (for offline)
  - ES2020+ JavaScript

## Development Notes

### Key Design Decisions

1. **Client-side only**: Simplified deployment, no auth needed for MVP
2. **Phoneme-first approach**: Builds on how children naturally segment words
3. **Invented spelling recognition**: Celebrates phonetic attempts before teaching standard spelling
4. **Selective correction**: Story mode limits to 2 corrections to avoid overwhelming
5. **No gamification**: Keeps focus on learning, not extrinsic rewards
6. **Tablet-friendly**: Large tap targets, minimal text

### Performance Considerations

- **Dataset size**: 156 words = ~50KB JSON (minimal load time)
- **DP alignment**: O(n*m) but n,m are small (typically < 10)
- **IndexedDB**: Async to avoid blocking UI
- **Service Worker**: Aggressive caching for offline use

## Troubleshooting

### Audio not working
- Ensure browser supports Web Speech API
- Check browser permissions for audio
- Try in Chrome/Edge (best TTS support)

### Offline mode not working
- Visit all pages before going offline
- Check DevTools → Application → Service Workers
- Clear cache and re-register SW

### Data not persisting
- Check if IndexedDB is enabled
- Look for errors in browser console
- Try export/import to backup data

### Tests failing
- Run `npm install` to ensure dependencies
- Check Jest configuration in `jest.config.js`
- Verify Node version (18+)

## Future Enhancements (Post-MVP)

- Handwriting recognition for more natural input
- Voice input for attempts (speech recognition)
- Multi-user support with profiles
- Teacher dashboard with class management
- More word sets (categorized by grade level)
- Animation and better visual feedback
- Accessibility improvements (screen reader support)
- Native mobile apps (React Native)

## License

MIT

## Credits

Built with ❤️ for young spellers everywhere.

Based on research in:
- Phonological awareness and literacy development
- Invented spelling stages
- Spaced repetition algorithms (SM-2)
- Grapheme-to-phoneme correspondences in English
