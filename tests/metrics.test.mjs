/* tests/metrics.test.mjs — derived numbers and the end-of-game verdict. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { getMetrics, compare, perfectMoves } from '../src/js/core/metrics.js';
import { matchPair, missPair, endGame } from '../src/js/core/state.js';
import { DIFFICULTIES } from '../src/js/core/config.js';
import { ALL_BOARDS, freshState, mismatchedIndices, flipTwo, playPerfect } from './helpers.mjs';

describe('accuracy', () => {
  test('is 100 only for a flawless run', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const state = playPerfect(difficulty, mode);
      assert.equal(getMetrics(state).accuracy, 100, `${difficulty}/${mode}`);
    }
  });

  test('drops below 100 as soon as a move is wasted', () => {
    let state = freshState('easy', 'numbers');
    state = missPair(flipTwo(state, mismatchedIndices(state)));
    for (const pairId of [...new Set(state.cards.map((card) => card.pairId))]) {
      const [a, b] = state.cards.filter((card) => card.pairId === pairId).map((card) => card.index);
      state = matchPair(flipTwo(state, [a, b]));
    }
    const { accuracy, moves, pairs } = getMetrics(state);
    assert.equal(pairs, 6);
    assert.equal(moves, 7);
    assert.equal(accuracy, Math.round((6 / 7) * 100));
    assert.ok(accuracy < 100, 'a wasted move must cost accuracy');
  });
  test('stays within 0-100 under heavy missing', () => {
    let state = freshState();
    for (let i = 0; i < 25; i++) {
      const [a, b] = mismatchedIndices(state);
      state = missPair(flipTwo(state, [a, b]));
    }
    const { accuracy } = getMetrics(state);
    assert.ok(accuracy >= 0 && accuracy <= 100, `accuracy was ${accuracy}`);
    assert.equal(accuracy, 0, '25 misses and no matches is 0%');
  });
  test('is 0, not NaN, before the first move', () => {
    const { accuracy } = getMetrics(freshState());
    assert.equal(accuracy, 0);
    assert.ok(!Number.isNaN(accuracy));
  });
});

describe('timeSeconds', () => {
  test('is the gap between the first flip and the finish', () => {
    const state = { ...freshState(), startTime: 10_000, endTime: 43_000 };
    assert.equal(getMetrics(state).timeSeconds, 33);
  });

  test('rounds to the nearest second', () => {
    assert.equal(getMetrics({ ...freshState(), startTime: 0, endTime: 1400 }).timeSeconds, 1);
    assert.equal(getMetrics({ ...freshState(), startTime: 0, endTime: 1600 }).timeSeconds, 2);
  });

  test('measures against `now` while the game is still running', () => {
    const state = { ...freshState(), startTime: 1_000, endTime: null };
    assert.equal(getMetrics(state, 21_000).timeSeconds, 20);
  });

  test('is 0 before the clock starts', () => {
    assert.equal(getMetrics(freshState(), 99_000).timeSeconds, 0);
  });

  test('is never negative, even with a clock that jumped backwards', () => {
    const state = { ...freshState(), startTime: 50_000, endTime: 10_000 };
    assert.equal(getMetrics(state).timeSeconds, 0);
  });
});

describe('pair counts', () => {
  test('report progress against the board size', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const metrics = getMetrics(endGame(playPerfect(difficulty, mode)));
      assert.equal(metrics.totalPairs, DIFFICULTIES[difficulty].pairs, `${difficulty}/${mode}`);
      assert.equal(metrics.pairs, metrics.totalPairs);
    }
  });

  test('totalPairs is known before anything is found', () => {
    assert.equal(getMetrics(freshState('hard', 'glyphs')).totalPairs, 12);
    assert.equal(getMetrics(freshState('hard', 'glyphs')).pairs, 0);
  });
});

describe('compare', () => {
  test('calls a first finish a baseline', () => {
    const verdict = compare({ timeSeconds: 40 }, null);
    assert.equal(verdict.status, 'first');
    assert.equal(verdict.delta, 0);
    assert.ok(verdict.title.length > 0);
    assert.ok(verdict.body.length > 0);
  });

  test('treats a missing best the same as null', () => {
    assert.equal(compare({ timeSeconds: 40 }, undefined).status, 'first');
  });

  test('reports a record with a positive gap', () => {
    const verdict = compare({ timeSeconds: 30 }, { timeSeconds: 45, moves: 8 });
    assert.equal(verdict.status, 'record');
    assert.equal(verdict.delta, 15);
    assert.match(verdict.body, /00:15/, 'the gap is shown as a readable duration');
  });

  test('reports a tie', () => {
    const verdict = compare({ timeSeconds: 30 }, { timeSeconds: 30, moves: 8 });
    assert.equal(verdict.status, 'tie');
    assert.equal(verdict.delta, 0);
  });

  test('reports a slower run and still renders the gap positively', () => {
    const verdict = compare({ timeSeconds: 50 }, { timeSeconds: 30, moves: 8 });
    assert.equal(verdict.status, 'slower');
    assert.equal(verdict.delta, -20, 'delta stays signed for callers');
    assert.match(verdict.body, /00:20/, 'but the player is never shown "-00:20"');
    assert.doesNotMatch(verdict.body, /-\d/);
  });

  test('always returns all four fields', () => {
    const cases = [null, { timeSeconds: 10 }, { timeSeconds: 30 }, { timeSeconds: 90 }];
    for (const best of cases) {
      const verdict = compare({ timeSeconds: 30 }, best);
      assert.equal(typeof verdict.status, 'string');
      assert.equal(typeof verdict.delta, 'number');
      assert.equal(typeof verdict.title, 'string');
      assert.equal(typeof verdict.body, 'string');
    }
  });
});

describe('perfectMoves', () => {
  test('is one move per pair', () => {
    assert.equal(perfectMoves(6), 6);
    assert.equal(perfectMoves(12), 12);
  });

  test('matches what a perfect run actually spends', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const state = playPerfect(difficulty, mode);
      assert.equal(state.moves, perfectMoves(DIFFICULTIES[difficulty].pairs), `${difficulty}/${mode}`);
    }
  });
});
