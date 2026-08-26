/* tests/config.test.mjs — board and face-pool invariants.*/

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  DIFFICULTIES, MODES, DIFFICULTY_KEYS, MODE_KEYS, MAX_PAIRS, TIMING,
  DEFAULT_DIFFICULTY, DEFAULT_MODE,
  getDifficulty, getMode, coerceDifficulty, coerceMode, assertBoardMath
} from '../src/js/core/config.js';

describe('board geometry', () => {
  test('every board has an even number of cells', () => {
    for (const key of DIFFICULTY_KEYS) {
      const { cols, rows } = DIFFICULTIES[key];
      assert.equal((cols * rows) % 2, 0, `${key} has ${cols * rows} cells`);
    }
  });

  test('cells equal pairs × 2 on every board', () => {
    for (const key of DIFFICULTY_KEYS) {
      const { cols, rows, pairs } = DIFFICULTIES[key];
      assert.equal(cols * rows, pairs * 2, `${key}: ${cols}×${rows} cannot hold ${pairs} pairs`);
    }
  });

  test('boards get progressively larger', () => {
    const sizes = DIFFICULTY_KEYS.map((key) => DIFFICULTIES[key].pairs);
    const sorted = [...sizes].sort((a, b) => a - b);
    assert.deepEqual(sizes, sorted, 'easy → medium → hard should not decrease in size');
  });

  test('assertBoardMath passes on the shipped config', () => {
    assert.doesNotThrow(() => assertBoardMath());
  });
});

describe('face pools', () => {
  test('every mode can fill the largest board', () => {
    for (const key of MODE_KEYS) {
      assert.ok(MODES[key].values(MAX_PAIRS).length >= MAX_PAIRS,
        `${key} supplies too few faces for ${MAX_PAIRS} pairs`);
    }
  });

  test('faces within a mode are unique', () => {
    for (const key of MODE_KEYS) {
      const faces = MODES[key].values(MAX_PAIRS);
      assert.equal(new Set(faces).size, faces.length, `${key} contains duplicates`);
    }
  });

  test('every face is a non-empty string', () => {
    for (const key of MODE_KEYS) {
      for (const face of MODES[key].values(MAX_PAIRS)) {
        assert.equal(typeof face, 'string');
        assert.ok(face.length > 0);
      }
    }
  });

  test('asking for fewer faces returns fewer faces', () => {
    for (const key of MODE_KEYS) {
      assert.equal(MODES[key].values(3).length, 3);
    }
  });
});

describe('lookups', () => {
  test('getDifficulty and getMode return the entry', () => {
    assert.equal(getDifficulty('easy').key, 'easy');
    assert.equal(getMode('glyphs').key, 'glyphs');
  });

  test('unknown keys throw RangeError with the valid options listed', () => {
    assert.throws(() => getDifficulty('impossible'), RangeError);
    assert.throws(() => getMode('hieroglyphs'), RangeError);
    assert.throws(() => getDifficulty('nope'), /easy, medium, hard/);
  });

  test('coerce falls back to the defaults instead of throwing', () => {
    assert.equal(coerceDifficulty('nonsense'), DEFAULT_DIFFICULTY);
    assert.equal(coerceMode('nonsense'), DEFAULT_MODE);
    assert.equal(coerceDifficulty(undefined), DEFAULT_DIFFICULTY);
    assert.equal(coerceDifficulty('hard'), 'hard', 'a valid key passes through');
  });

  test('the defaults are themselves valid', () => {
    assert.doesNotThrow(() => getDifficulty(DEFAULT_DIFFICULTY));
    assert.doesNotThrow(() => getMode(DEFAULT_MODE));
  });
});

describe('immutability', () => {
  test('config objects are frozen, so no module can edit them at runtime', () => {
    assert.ok(Object.isFrozen(DIFFICULTIES));
    assert.ok(Object.isFrozen(MODES));
    assert.ok(Object.isFrozen(TIMING));
    assert.ok(Object.isFrozen(DIFFICULTIES.easy));
  });
});

describe('timing', () => {
  test('delays are positive numbers', () => {
    for (const [name, ms] of Object.entries(TIMING)) {
      assert.equal(typeof ms, 'number', name);
      assert.ok(ms > 0, `${name} must be positive`);
    }
  });

  test('a mismatched pair stays visible longer than a matched one', () => {
    assert.ok(TIMING.flipBack > TIMING.matchPause,
      'the player needs longer to memorise cards that turn back over');
  });
});
