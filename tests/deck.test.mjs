/* tests/deck.test.mjs — deck construction and shuffling.*/

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { shuffle, createDeck } from '../src/js/core/deck.js';
import { DIFFICULTIES } from '../src/js/core/config.js';
import { ALL_BOARDS, seededRandom } from './helpers.mjs';

describe('shuffle', () => {
  test('preserves the multiset', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const out = shuffle(input);
    assert.deepEqual([...out].sort((a, b) => a - b), input);
  });

  test('does not mutate its argument', () => {
    const input = [1, 2, 3, 4, 5];
    shuffle(input);
    assert.deepEqual(input, [1, 2, 3, 4, 5]);
  });

  test('handles empty and single-element lists', () => {
    assert.deepEqual(shuffle([]), []);
    assert.deepEqual(shuffle(['x']), ['x']);
  });

  test('is deterministic given a deterministic source', () => {
    const a = shuffle([1, 2, 3, 4, 5, 6, 7, 8], seededRandom(42));
    const b = shuffle([1, 2, 3, 4, 5, 6, 7, 8], seededRandom(42));
    assert.deepEqual(a, b);
  });

  test('actually reorders — 200 shuffles of 12 items are not all identity', () => {
    const input = Array.from({ length: 12 }, (_, i) => i);
    let moved = 0;
    for (let i = 0; i < 200; i++) {
      const out = shuffle(input);
      if (out.some((value, index) => value !== index)) moved++;
    }
    assert.ok(moved > 190, `only ${moved}/200 shuffles changed the order`);
  });
});

describe('createDeck', () => {
  test('fills every board exactly, in every mode', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const { cols, rows } = DIFFICULTIES[difficulty];
      const deck = createDeck(difficulty, mode);
      assert.equal(deck.length, cols * rows, `${difficulty}/${mode}`);
    }
  });

  test('contains exactly two cards per pairId', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const deck = createDeck(difficulty, mode);
      const counts = new Map();
      for (const card of deck) {
        counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1);
      }
      assert.equal(counts.size, DIFFICULTIES[difficulty].pairs, `${difficulty}/${mode} pair count`);
      for (const [pairId, count] of counts) {
        assert.equal(count, 2, `${difficulty}/${mode} pairId ${pairId} appears ${count}×`);
      }
    }
  });

  test('never contains an undefined face', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      for (const card of createDeck(difficulty, mode)) {
        assert.equal(typeof card.value, 'string', `${difficulty}/${mode}`);
        assert.notEqual(card.value, 'undefined');
        assert.ok(card.value.length > 0);
      }
    }
  });

  test('the two cards of a pair carry the same face', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const byPair = new Map();
      for (const card of createDeck(difficulty, mode)) {
        if (byPair.has(card.pairId)) {
          assert.equal(byPair.get(card.pairId), card.value, `${difficulty}/${mode}`);
        } else {
          byPair.set(card.pairId, card.value);
        }
      }
    }
  });

  test('equal faces always imply an equal pairId', () => {
    for (const { difficulty, mode } of ALL_BOARDS) {
      const seen = new Map();
      for (const card of createDeck(difficulty, mode)) {
        if (seen.has(card.value)) assert.equal(seen.get(card.value), card.pairId);
        else seen.set(card.value, card.pairId);
      }
    }
  });

  test('indices run 0..n-1 in array order', () => {
    const deck = createDeck('hard', 'numbers');
    deck.forEach((card, i) => assert.equal(card.index, i));
  });

  test('every card starts face down and unmatched', () => {
    for (const card of createDeck('medium', 'letters')) {
      assert.equal(card.flipped, false);
      assert.equal(card.matched, false);
    }
  });

  test('rejects unknown difficulties and modes', () => {
    assert.throws(() => createDeck('impossible', 'glyphs'), RangeError);
    assert.throws(() => createDeck('easy', 'hieroglyphs'), RangeError);
  });

  test('two decks of the same board differ in order', () => {
    const a = createDeck('hard', 'numbers').map((c) => c.value).join();
    const b = createDeck('hard', 'numbers').map((c) => c.value).join();
    assert.notEqual(a, b, 'a reshuffled 24-card deck should not repeat exactly');
  });
});
