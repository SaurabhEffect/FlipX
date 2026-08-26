/* tests/rules.test.mjs — the predicates. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isValidMove, isPairMatch, isGameWon, isAwaitingResolution, MAX_FLIPPED } from '../src/js/core/rules.js';
import { flipCard, matchPair, missPair, endGame } from '../src/js/core/state.js';
import { freshState, pairIndices, mismatchedIndices, flipTwo, playPerfect } from './helpers.mjs';

describe('isValidMove', () => {
  test('allows the first flip', () => {
    assert.equal(isValidMove(freshState(), 0), true);
  });

  test('allows the second flip — regression, docs had === 0 here', () => {
    const state = flipCard(freshState(), 0);
    assert.equal(state.flipped.length, 1);
    assert.equal(isValidMove(state, 1), true, 'a second card must be flippable');
  });

  test('refuses a third flip', () => {
    const base = freshState();
    const state = flipTwo(base, mismatchedIndices(base));
    const third = state.cards.find((card) => !card.flipped)?.index;
    assert.equal(isValidMove(state, third), false);
  });

  test('refuses a card that is already face up', () => {
    const state = flipCard(freshState(), 3);
    assert.equal(isValidMove(state, 3), false);
  });

  test('refuses a card that is already matched', () => {
    let state = freshState();
    const [a, b] = pairIndices(state);
    state = matchPair(flipTwo(state, [a, b]));
    assert.equal(state.cards[a].matched, true);
    assert.equal(isValidMove(state, a), false);
    assert.equal(isValidMove(state, b), false);
  });

  test('allows a card again after its pair was missed', () => {
    let state = freshState();
    const [a, b] = mismatchedIndices(state);
    state = missPair(flipTwo(state, [a, b]));
    assert.equal(isValidMove(state, a), true);
  });

  test('refuses indices outside the deck', () => {
    const state = freshState();
    assert.equal(isValidMove(state, -1), false);
    assert.equal(isValidMove(state, state.cards.length), false);
    assert.equal(isValidMove(state, 999), false);
    assert.equal(isValidMove(state, NaN), false);
  });

  test('refuses every move once the game has ended', () => {
    assert.equal(isValidMove(endGame(freshState()), 0), false);
  });

  test('MAX_FLIPPED is 2', () => {
    assert.equal(MAX_FLIPPED, 2);
  });
});

describe('isPairMatch', () => {
  test('is false with zero or one card up', () => {
    const state = freshState();
    assert.equal(isPairMatch(state), false);
    assert.equal(isPairMatch(flipCard(state, pairIndices(state)[0])), false);
  });

  test('is true for a real pair', () => {
    const state = freshState();
    assert.equal(isPairMatch(flipTwo(state, pairIndices(state))), true);
  });

  test('is false for two different pairs', () => {
    const state = freshState();
    assert.equal(isPairMatch(flipTwo(state, mismatchedIndices(state))), false);
  });
});

describe('isGameWon', () => {
  test('is false on a fresh board', () => {
    assert.equal(isGameWon(freshState()), false);
  });

  test('is false after only some pairs are found', () => {
    let state = freshState();
    state = matchPair(flipTwo(state, pairIndices(state)));
    assert.equal(state.matchedPairs, 1);
    assert.equal(isGameWon(state), false);
  });

  test('is true once every pair is found', () => {
    assert.equal(isGameWon(playPerfect()), true);
  });

  test('is false for an empty deck rather than vacuously true', () => {
    assert.equal(isGameWon({ cards: [], matchedPairs: 0 }), false);
  });
});

describe('isAwaitingResolution', () => {
  test('tracks the flip buffer', () => {
    const state = freshState();
    assert.equal(isAwaitingResolution(state), false);
    assert.equal(isAwaitingResolution(flipCard(state, 0)), false);
    assert.equal(isAwaitingResolution(flipTwo(state, mismatchedIndices(state))), true);
  });
});
