/* tests/state.test.mjs — the transitions. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  createGameState, flipCard, matchPair, missPair, resolvePair, endGame
} from '../src/js/core/state.js';
import { isValidMove, isGameWon } from '../src/js/core/rules.js';
import { DIFFICULTIES } from '../src/js/core/config.js';
import {
  ALL_BOARDS, seededRandom, freshState, pairIndices, mismatchedIndices, flipTwo, playPerfect
} from './helpers.mjs';

describe('createGameState', () => {
  test('starts empty, active and unwon', () => {
    const state = freshState();
    assert.equal(state.flipped.length, 0);
    assert.equal(state.matchedPairs, 0);
    assert.equal(state.moves, 0);
    assert.equal(state.startTime, null);
    assert.equal(state.endTime, null);
    assert.equal(state.isActive, true);
    assert.equal(state.won, false);
  });

  test('carries the chosen board and mode', () => {
    const state = createGameState('hard', 'letters');
    assert.equal(state.difficulty, 'hard');
    assert.equal(state.mode, 'letters');
    assert.equal(state.cards.length, DIFFICULTIES.hard.pairs * 2);
  });

  test('rejects an unknown board before building a deck', () => {
    assert.throws(() => createGameState('impossible', 'glyphs'), RangeError);
    assert.throws(() => createGameState('easy', 'hieroglyphs'), RangeError);
  });

  test('gives each game its own id', () => {
    const ids = new Set(Array.from({ length: 50 }, () => freshState().gameId));
    assert.ok(ids.size > 45, `only ${ids.size}/50 game ids were unique`);
  });

  test('is reproducible when the random source and clock are injected', () => {
    const options = () => ({ random: seededRandom(7), now: () => 1000 });
    const a = createGameState('medium', 'numbers', options());
    const b = createGameState('medium', 'numbers', options());
    assert.equal(a.gameId, b.gameId);
    assert.deepEqual(a.cards, b.cards);
  });
});

describe('flipCard', () => {
  test('leaves the previous state untouched', () => {
    const before = freshState();
    const snapshot = structuredClone(before);
    flipCard(before, 0);
    assert.deepEqual(before, snapshot, 'flipCard must not mutate its argument');
  });

  test('returns a new object, not the same reference', () => {
    const before = freshState();
    assert.notEqual(flipCard(before, 0), before);
  });

  test('turns exactly one card face up', () => {
    const state = flipCard(freshState(), 2);
    assert.equal(state.cards[2].flipped, true);
    assert.equal(state.cards.filter((card) => card.flipped).length, 1);
    assert.deepEqual(state.flipped, [2]);
  });

  test('returns the same state for an illegal move', () => {
    const state = flipCard(freshState(), 0);
    assert.equal(flipCard(state, 0), state, 're-flipping a face-up card is a no-op');
    assert.equal(flipCard(state, 99), state, 'an out-of-range index is a no-op');
  });

  test('starts the clock on the first flip', () => {
    const state = flipCard(freshState(), 0, () => 5000);
    assert.equal(state.startTime, 5000);
  });

  test('never restarts the clock', () => {
    let state = flipCard(freshState(), 0, () => 5000);
    state = flipCard(state, 1, () => 9999);
    assert.equal(state.startTime, 5000, 'the clock belongs to the game, not the move');
  });

  test('an illegal first move does not start the clock', () => {
    assert.equal(flipCard(freshState(), 99, () => 5000).startTime, null);
  });
});

describe('matchPair', () => {
  test('keeps both cards visible and locked', () => {
    let state = freshState();
    const [a, b] = pairIndices(state);
    state = matchPair(flipTwo(state, [a, b]));

    for (const index of [a, b]) {
      assert.equal(state.cards[index].matched, true);
      assert.equal(state.cards[index].flipped, true, 'a matched card stays face up');
    }
    assert.deepEqual(state.flipped, [], 'the buffer is cleared for the next turn');
  });

  test('counts one pair and one move', () => {
    const base = freshState();
    const state = matchPair(flipTwo(base, pairIndices(base)));
    assert.equal(state.matchedPairs, 1);
    assert.equal(state.moves, 1);
  });

  test('does not mutate its argument', () => {
    const base = freshState();
    const before = flipTwo(base, pairIndices(base));
    const snapshot = structuredClone(before);
    matchPair(before);
    assert.deepEqual(before, snapshot);
  });
});

describe('missPair', () => {
  test('counts a move — regression, docs only counted matches', () => {
    let state = freshState();
    state = missPair(flipTwo(state, mismatchedIndices(state)));
    assert.equal(state.moves, 1, 'a failed attempt is still an attempt');
    assert.equal(state.matchedPairs, 0);
  });

  test('turns both cards back over', () => {
    let state = freshState();
    const [a, b] = mismatchedIndices(state);
    state = missPair(flipTwo(state, [a, b]));

    assert.equal(state.cards[a].flipped, false);
    assert.equal(state.cards[b].flipped, false);
    assert.equal(state.cards[a].matched, false);
    assert.deepEqual(state.flipped, []);
  });

  test('misses accumulate', () => {
    let state = freshState();
    for (let i = 0; i < 4; i++) {
      const [a, b] = mismatchedIndices(state);
      state = missPair(flipTwo(state, [a, b]));
    }
    assert.equal(state.moves, 4);
    assert.equal(state.matchedPairs, 0);
  });
});

describe('resolution guards', () => {
  test('matchPair and missPair throw with fewer than two cards up', () => {
    const state = freshState();
    assert.throws(() => matchPair(state), /exactly 2 cards face up/);
    assert.throws(() => missPair(state), /exactly 2 cards face up/);
    assert.throws(() => matchPair(flipCard(state, 0)), /got 1/);
  });
});

describe('resolvePair', () => {
  test('routes a real pair to matchPair', () => {
    const base = freshState();
    const state = resolvePair(flipTwo(base, pairIndices(base)));
    assert.equal(state.matchedPairs, 1);
    assert.equal(state.moves, 1);
  });

  test('routes a mismatch to missPair', () => {
    const base = freshState();
    const state = resolvePair(flipTwo(base, mismatchedIndices(base)));
    assert.equal(state.matchedPairs, 0);
    assert.equal(state.moves, 1);
  });
});

describe('endGame', () => {
  test('freezes the board and stamps the finish time', () => {
    const state = endGame(playPerfect(), () => 12345);
    assert.equal(state.isActive, false);
    assert.equal(state.endTime, 12345);
    assert.equal(state.won, true);
    assert.equal(isValidMove(state, 0), false);
  });

  test('an abandoned board is not a win', () => {
    const state = endGame(flipCard(freshState(), 0));
    assert.equal(state.won, false);
    assert.equal(state.isActive, false);
  });
});

describe('full games', () => {
  test('a perfect run clears every board × mode in exactly `pairs` moves', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const state = playPerfect(difficulty, mode);
      const { pairs } = DIFFICULTIES[difficulty];

      assert.equal(state.matchedPairs, pairs, `${difficulty}/${mode} pairs`);
      assert.equal(state.moves, pairs, `${difficulty}/${mode} moves — perfect recall wastes none`);
      assert.equal(isGameWon(state), true, `${difficulty}/${mode} should be won`);
      assert.ok(state.cards.every((card) => card.matched), `${difficulty}/${mode} leftovers`);
    }
  });

  test('random play always terminates in a win with coherent counters', () => {
    const random = seededRandom(2026);

    for (const { difficulty, mode } of ALL_BOARDS) {
      for (let round = 0; round < 30; round++) {
        let state = createGameState(difficulty, mode, { random });
        let guard = 0;

        while (!isGameWon(state)) {
          if (++guard > 5000) assert.fail(`${difficulty}/${mode} did not finish in 5000 flips`);

          const options = state.cards.filter((card) => isValidMove(state, card.index));
          const pick = options[Math.floor(random() * options.length)];
          state = flipCard(state, pick.index);

          if (state.flipped.length === 2) state = resolvePair(state);
        }

        const { pairs } = DIFFICULTIES[difficulty];
        assert.equal(state.matchedPairs, pairs);
        assert.ok(state.moves >= pairs, 'no run can beat one move per pair');
        assert.equal(state.flipped.length, 0);
        assert.ok(state.cards.every((card) => card.matched && card.flipped));
      }
    }
  });
});
