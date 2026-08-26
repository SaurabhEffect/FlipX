/* core/state.js — game state and its transitions. */

import { createDeck } from './deck.js';
import { getDifficulty, getMode } from './config.js';
import { isValidMove, isPairMatch, isGameWon, MAX_FLIPPED } from './rules.js';

export function createGameState(difficultyKey, modeKey, options = {}) {
  const { random = Math.random, now = Date.now } = options;
  getDifficulty(difficultyKey);
  getMode(modeKey);
  return {
    gameId: `g${now().toString(36)}${Math.floor(random() * 1e6).toString(36)}`,
    difficulty: difficultyKey,
    mode: modeKey,
    cards: createDeck(difficultyKey, modeKey, random),
    flipped: [],
    matchedPairs: 0,
    moves: 0,
    startTime: null,
    endTime: null,
    isActive: true,
    won: false
  };
}

export function flipCard(state, index, now = Date.now) {
  if (!isValidMove(state, index)) return state;
  return {
    ...state,
    cards: state.cards.map((card, i) => (i === index ? { ...card, flipped: true } : card)),
    flipped: [...state.flipped, index],
    startTime: state.startTime === null ? now() : state.startTime
  };
}

export function matchPair(state) {
  assertResolvable(state, 'matchPair');
  const [first, second] = state.flipped;
  return {
    ...state,
    cards: state.cards.map((card, i) =>
      i === first || i === second ? { ...card, matched: true, flipped: true } : card),
    flipped: [],
    matchedPairs: state.matchedPairs + 1,
    moves: state.moves + 1
  };
}

export function missPair(state) {
  assertResolvable(state, 'missPair');
  const [first, second] = state.flipped;
  return {
    ...state,
    cards: state.cards.map((card, i) =>
      i === first || i === second ? { ...card, flipped: false } : card),
    flipped: [],
    moves: state.moves + 1
  };
}

export function resolvePair(state) {
  return isPairMatch(state) ? matchPair(state) : missPair(state);
}

export function endGame(state, now = Date.now) {
  return {
    ...state,
    isActive: false,
    won: isGameWon(state),
    endTime: now()
  };
}

function assertResolvable(state, caller) {
  if (state.flipped.length !== MAX_FLIPPED) throw new Error(`${caller}() needs exactly ${MAX_FLIPPED} cards face up, got ${state.flipped.length}.`);
}
