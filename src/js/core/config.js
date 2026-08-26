/* core/config.js — static game configuration. */

export const DIFFICULTIES = Object.freeze({
  easy:   Object.freeze({ key: 'easy',   name: 'Easy',   cols: 4, rows: 3, pairs: 6,  label: '4 × 3 · 6 pairs'  }),
  medium: Object.freeze({ key: 'medium', name: 'Medium', cols: 4, rows: 4, pairs: 8,  label: '4 × 4 · 8 pairs'  }),
  hard:   Object.freeze({ key: 'hard',   name: 'Hard',   cols: 6, rows: 4, pairs: 12, label: '6 × 4 · 12 pairs' })
});

const GLYPH_POOL = Object.freeze([
  'leaf', 'wave', 'sun', 'moon', 'mountain', 'vase',
  'sprout', 'flower', 'fish', 'bird', 'shell', 'spiral'
]);

const LETTER_POOL = Object.freeze('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

export const MODES = Object.freeze({
  glyphs: Object.freeze({
    key: 'glyphs', 
    name: 'Glyphs', 
    render: 'glyph', 
    sample: 'leaf',
    values: (count) => GLYPH_POOL.slice(0, count)
  }),
  numbers: Object.freeze({
    key: 'numbers', 
    name: 'Numbers', 
    render: 'text', 
    sample: '7',
    values: (count) => Array.from({ length: count }, (_, i) => String(i + 1))
  }),
  letters: Object.freeze({
    key: 'letters', 
    name: 'Letters', 
    render: 'text', 
    sample: 'K',
    values: (count) => LETTER_POOL.slice(0, count)
  })
});

export const TIMING = Object.freeze({
  matchPause: 340,
  flipBack:   760, 
  winPause:   680   
});

export const DIFFICULTY_KEYS = Object.freeze(Object.keys(DIFFICULTIES));
export const MODE_KEYS = Object.freeze(Object.keys(MODES));
export const DEFAULT_DIFFICULTY = 'medium';
export const DEFAULT_MODE = 'glyphs';

export const MAX_PAIRS = Math.max(...DIFFICULTY_KEYS.map((k) => DIFFICULTIES[k].pairs));

export function getDifficulty(key) {
  const difficulty = DIFFICULTIES[key];
  if (!difficulty) throw new RangeError(`Unknown difficulty "${key}". Expected one of: ${DIFFICULTY_KEYS.join(', ')}`);
  return difficulty;
}

export function getMode(key) {
  const mode = MODES[key];
  if (!mode) throw new RangeError(`Unknown mode "${key}". Expected one of: ${MODE_KEYS.join(', ')}`);
  return mode;
}

export function coerceDifficulty(key) {
  return DIFFICULTIES[key] ? key : DEFAULT_DIFFICULTY;
}

export function coerceMode(key) {
  return MODES[key] ? key : DEFAULT_MODE;
}

export function assertBoardMath() {
  for (const key of DIFFICULTY_KEYS) {
    const { cols, rows, pairs } = DIFFICULTIES[key];
    const cells = cols * rows;
    if (cells % 2 !== 0) throw new Error(`Board "${key}" has ${cells} cells; a memory board needs an even count.`);
    if (cells !== pairs * 2) throw new Error(`Board "${key}" has ${cells} cells but declares ${pairs} pairs (${pairs * 2} cards).`);
  }
  for (const key of MODE_KEYS) {
    const supplied = MODES[key].values(MAX_PAIRS).length;
    if (supplied < MAX_PAIRS) throw new Error(`Mode "${key}" supplies only ${supplied} faces but the largest board needs ${MAX_PAIRS}.`);
  }
}
