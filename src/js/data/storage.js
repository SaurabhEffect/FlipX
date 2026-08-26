/* data/storage.js — the only module that talks to localStorage. */

import { coerceDifficulty, coerceMode, DEFAULT_DIFFICULTY, DEFAULT_MODE } from '../core/config.js';

export const NAMESPACE = 'flipx_';
export const STATS_KEY = 'stats';
export const PREFS_KEY = 'prefs';
export const STATS_VERSION = 1;
export const HISTORY_LIMIT = 20;

const emptyStats = () => ({
  version: STATS_VERSION,
  totalGames: 0,
  totalMoves: 0,
  history: [],
  byDifficulty: {},
  bests: {}
});

const defaultPrefs = () => ({
  theme: null,
  sound: true,
  lastDifficulty: DEFAULT_DIFFICULTY,
  lastMode: DEFAULT_MODE
});

/* ------------------------------------------------------------------ driver */

/** @type {Map<string, string>} */
const memory = new Map();
let usingMemory = false;

const memoryDriver = {
  get: (key) => (memory.has(key) ? memory.get(key) : null),
  set: (key, value) => { memory.set(key, value); },
  remove: (key) => { memory.delete(key); }
};

function driver() {
  try {
    const store = globalThis.localStorage;
    if (!store) throw new Error('no localStorage');
    const probe = `${NAMESPACE}__probe`;
    store.setItem(probe, '1');
    store.removeItem(probe);
    usingMemory = false;
    return {
      get: (key) => store.getItem(key),
      set: (key, value) => store.setItem(key, value),
      remove: (key) => store.removeItem(key)
    };
  } catch {
    usingMemory = true;
    return memoryDriver;
  }
}

export function isPersistent() {
  driver();
  return !usingMemory;
}

export function _resetMemory() {
  memory.clear();
  usingMemory = false;
}

function read(key, fallback) {
  try {
    const raw = driver().get(NAMESPACE + key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch (error) {
    console.warn(`FlipX: could not read "${key}", using defaults.`, error);
    return fallback;
  }
}

function write(key, value) {
  try {
    driver().set(NAMESPACE + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`FlipX: could not save "${key}".`, error);
    memoryDriver.set(NAMESPACE + key, JSON.stringify(value));
    usingMemory = true;
    return false;
  }
}

/* ------------------------------------------------------------------- stats */

export function getStats() {
  const stored = read(STATS_KEY, null);
  const stats = { ...emptyStats(), ...(stored ?? {}) };
  if (!Array.isArray(stats.history)) stats.history = [];
  if (!stats.byDifficulty || typeof stats.byDifficulty !== 'object') stats.byDifficulty = {};
  if (!stats.bests || typeof stats.bests !== 'object') stats.bests = {};
  return stats;
}

export function bestKey(difficulty, mode) {
  return `${difficulty}:${mode}`;
}

export function getBest(difficulty, mode) {
  return getStats().bests[bestKey(difficulty, mode)] ?? null;
}

export function recordGame(result) {
  const { difficulty, mode, timeSeconds, moves, accuracy, date = Date.now() } = result;
  const stats = getStats();
  stats.totalGames += 1;
  stats.totalMoves += moves;
  const board = stats.byDifficulty[difficulty] ?? {
    played: 0, totalTime: 0, bestTime: null, bestMoves: null
  };
  board.played += 1;
  board.totalTime += timeSeconds;
  board.bestTime = board.bestTime === null ? timeSeconds : Math.min(board.bestTime, timeSeconds);
  board.bestMoves = board.bestMoves === null ? moves : Math.min(board.bestMoves, moves);
  stats.byDifficulty[difficulty] = board;
  const key = bestKey(difficulty, mode);
  const previous = stats.bests[key];
  if (!previous || timeSeconds < previous.timeSeconds) stats.bests[key] = { timeSeconds, moves, date };
  stats.history = [
    { id: `h${date.toString(36)}`, date, difficulty, mode, timeSeconds, moves, accuracy },
    ...stats.history
  ].slice(0, HISTORY_LIMIT);
  write(STATS_KEY, stats);
  return stats;
}

export function resetStats() {
  const fresh = emptyStats();
  write(STATS_KEY, fresh);
  return fresh;
}

/* ------------------------------------------------------------- preferences */

export function getPrefs() {
  const stored = read(PREFS_KEY, null);
  const prefs = { ...defaultPrefs(), ...(stored ?? {}) };
  return {
    theme: prefs.theme === 'pixel-retro' || prefs.theme === 'earthy-boho' ? prefs.theme : null,
    sound: Boolean(prefs.sound),
    lastDifficulty: coerceDifficulty(prefs.lastDifficulty),
    lastMode: coerceMode(prefs.lastMode)
  };
}

export function setPrefs(patch) {
  const next = { ...getPrefs(), ...patch };
  write(PREFS_KEY, next);
  return next;
}
