/* tests/helpers.mjs — shared fixtures. */

import { DIFFICULTY_KEYS, MODE_KEYS } from '../src/js/core/config.js';
import { createGameState, flipCard, matchPair } from '../src/js/core/state.js';
export { DIFFICULTY_KEYS, MODE_KEYS };

export const ALL_BOARDS = DIFFICULTY_KEYS.flatMap(
  (difficulty) => MODE_KEYS.map((mode) => ({ difficulty, mode }))
);

export function seededRandom(seed = 1) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

export function freshState(difficulty = 'easy', mode = 'numbers') {
  return createGameState(difficulty, mode);
}

export function pairIndices(state, pairId = state.cards[0].pairId) {
  return state.cards.filter((card) => card.pairId === pairId).map((card) => card.index);
}

export function mismatchedIndices(state) {
  const first = state.cards[0];
  const other = state.cards.find((card) => card.pairId !== first.pairId);
  return [first.index, other.index];
}

export function flipTwo(state, [a, b]) {
  return flipCard(flipCard(state, a), b);
}

export function playPerfect(difficulty = 'easy', mode = 'numbers') {
  let state = createGameState(difficulty, mode);
  const pairIds = [...new Set(state.cards.map((card) => card.pairId))];
  for (const pairId of pairIds) {
    state = matchPair(flipTwo(state, pairIndices(state, pairId)));
  }
  return state;
}

export class FakeStorage {
  constructor({ failOnWrite = false } = {}) {
    this.map = new Map();
    this.failOnWrite = failOnWrite;
  }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) {
    if (this.failOnWrite) throw new DOMException('QuotaExceededError');
    this.map.set(key, String(value));
  }
  removeItem(key) { this.map.delete(key); }
  clear() { this.map.clear(); }
  get length() { return this.map.size; }
}

export function withFakeStorage(options) {
  const previous = globalThis.localStorage;
  const previousWarn = console.warn;
  const fake = new FakeStorage(options);
  Object.defineProperty(globalThis, 'localStorage', {
    value: fake, writable: true, configurable: true
  });
  console.warn = () => {};
  return {
    fake,
    restore() {
      if (previous === undefined) delete globalThis.localStorage;
      else Object.defineProperty(globalThis, 'localStorage', {
        value: previous, writable: true, configurable: true
      });
      console.warn = previousWarn;
    }
  };
}
