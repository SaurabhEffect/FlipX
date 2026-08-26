/* tests/storage.test.mjs — the persistence layer. */

import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  NAMESPACE, STATS_KEY, PREFS_KEY, STATS_VERSION, HISTORY_LIMIT,
  getStats, bestKey, getBest, recordGame, resetStats,
  getPrefs, setPrefs, isPersistent, _resetMemory
} from '../src/js/data/storage.js';
import { DEFAULT_DIFFICULTY, DEFAULT_MODE } from '../src/js/core/config.js';
import { withFakeStorage } from './helpers.mjs';

const game = (patch = {}) => ({
  difficulty: 'easy',
  mode: 'numbers',
  timeSeconds: 40,
  moves: 8,
  accuracy: 75,
  date: 1_700_000_000_000,
  ...patch
});

let handle;

beforeEach(() => {
  handle = withFakeStorage();
  _resetMemory();
});

afterEach(() => {
  handle.restore();
  _resetMemory();
});

describe('defaults', () => {
  test('an untouched browser reports empty stats, not undefined fields', () => {
    const stats = getStats();
    assert.equal(stats.version, STATS_VERSION);
    assert.equal(stats.totalGames, 0);
    assert.equal(stats.totalMoves, 0);
    assert.deepEqual(stats.history, []);
    assert.deepEqual(stats.byDifficulty, {});
    assert.deepEqual(stats.bests, {});
  });

  test('preferences default to "follow the OS" with sound on', () => {
    const prefs = getPrefs();
    assert.equal(prefs.theme, null);
    assert.equal(prefs.sound, true);
    assert.equal(prefs.lastDifficulty, DEFAULT_DIFFICULTY);
    assert.equal(prefs.lastMode, DEFAULT_MODE);
  });

  test('reports itself as persistent when localStorage accepts writes', () => {
    assert.equal(isPersistent(), true);
  });
});

describe('recordGame', () => {
  test('round-trips through storage', () => {
    recordGame(game());
    const stats = getStats();

    assert.equal(stats.totalGames, 1);
    assert.equal(stats.totalMoves, 8);
    assert.equal(stats.history.length, 1);
    assert.equal(stats.history[0].timeSeconds, 40);
  });

  test('writes under the namespaced key', () => {
    recordGame(game());
    assert.ok(handle.fake.getItem(NAMESPACE + STATS_KEY), 'nothing was written to flipx_stats');
  });

  test('accumulates lifetime totals across games', () => {
    recordGame(game({ moves: 8 }));
    recordGame(game({ moves: 11, date: game().date + 1000 }));

    const stats = getStats();
    assert.equal(stats.totalGames, 2);
    assert.equal(stats.totalMoves, 19);
  });

  test('aggregates per board size', () => {
    recordGame(game({ difficulty: 'easy', timeSeconds: 40, moves: 8 }));
    recordGame(game({ difficulty: 'easy', timeSeconds: 30, moves: 10, date: 1 }));
    recordGame(game({ difficulty: 'hard', timeSeconds: 90, moves: 20, date: 2 }));

    const { byDifficulty } = getStats();
    assert.equal(byDifficulty.easy.played, 2);
    assert.equal(byDifficulty.easy.totalTime, 70, 'totalTime feeds the average column');
    assert.equal(byDifficulty.easy.bestTime, 30);
    assert.equal(byDifficulty.easy.bestMoves, 8, 'best time and fewest moves are tracked separately');
    assert.equal(byDifficulty.hard.played, 1);
    assert.equal(byDifficulty.medium, undefined, 'an unplayed board has no row');
  });

  test('keeps records per board *and* mode', () => {
    recordGame(game({ difficulty: 'easy', mode: 'numbers', timeSeconds: 40 }));
    recordGame(game({ difficulty: 'easy', mode: 'glyphs', timeSeconds: 55, date: 1 }));

    const { bests } = getStats();
    assert.equal(bests[bestKey('easy', 'numbers')].timeSeconds, 40);
    assert.equal(bests[bestKey('easy', 'glyphs')].timeSeconds, 55);
    assert.equal(bests[bestKey('hard', 'numbers')], undefined);
  });
});

describe('history', () => {
  test('is newest first', () => {
    recordGame(game({ date: 1_000, timeSeconds: 10 }));
    recordGame(game({ date: 2_000, timeSeconds: 20 }));
    recordGame(game({ date: 3_000, timeSeconds: 30 }));

    const dates = getStats().history.map((row) => row.date);
    assert.deepEqual(dates, [3_000, 2_000, 1_000]);
  });

  test(`is capped at ${HISTORY_LIMIT} rows`, () => {
    for (let i = 1; i <= HISTORY_LIMIT + 7; i++) {
      recordGame(game({ date: i * 1_000, timeSeconds: i }));
    }

    const stats = getStats();
    assert.equal(stats.history.length, HISTORY_LIMIT, 'the list must not grow forever');
    assert.equal(stats.totalGames, HISTORY_LIMIT + 7, 'but the lifetime count still counts them all');
    assert.equal(stats.history[0].timeSeconds, HISTORY_LIMIT + 7, 'the newest row is kept');
  });

  test('every row carries what the stats screen renders', () => {
    recordGame(game());
    const [row] = getStats().history;
    for (const field of ['id', 'date', 'difficulty', 'mode', 'timeSeconds', 'moves', 'accuracy']) {
      assert.notEqual(row[field], undefined, `history row is missing ${field}`);
    }
  });
});

describe('getBest', () => {
  test('is null before anything has been played', () => {
    assert.equal(getBest('easy', 'numbers'), null);
  });

  test('returns the record after a first game', () => {
    recordGame(game({ timeSeconds: 40, moves: 8 }));
    const best = getBest('easy', 'numbers');
    assert.equal(best.timeSeconds, 40);
    assert.equal(best.moves, 8);
  });

  test('improves on a faster run', () => {
    recordGame(game({ timeSeconds: 40 }));
    recordGame(game({ timeSeconds: 25, date: 1 }));
    assert.equal(getBest('easy', 'numbers').timeSeconds, 25);
  });

  test('a slower run does not overwrite the best', () => {
    recordGame(game({ timeSeconds: 25, moves: 6 }));
    recordGame(game({ timeSeconds: 90, moves: 30, date: 1 }));

    const best = getBest('easy', 'numbers');
    assert.equal(best.timeSeconds, 25);
    assert.equal(best.moves, 6, 'the whole record belongs to the best run');
  });

  test('an equal time does not overwrite either', () => {
    recordGame(game({ timeSeconds: 30, moves: 6 }));
    recordGame(game({ timeSeconds: 30, moves: 12, date: 1 }));
    assert.equal(getBest('easy', 'numbers').moves, 6, 'ties keep the earlier record');
  });

  test('is not affected by another mode on the same board', () => {
    recordGame(game({ mode: 'glyphs', timeSeconds: 12 }));
    assert.equal(getBest('easy', 'numbers'), null);
  });
});

describe('resetStats', () => {
  test('clears every game record', () => {
    recordGame(game());
    resetStats();

    const stats = getStats();
    assert.equal(stats.totalGames, 0);
    assert.deepEqual(stats.history, []);
    assert.deepEqual(stats.bests, {});
    assert.equal(getBest('easy', 'numbers'), null);
  });

  test('leaves preferences alone', () => {
    setPrefs({ theme: 'pixel-retro', sound: false, lastDifficulty: 'hard' });
    recordGame(game());
    resetStats();

    const prefs = getPrefs();
    assert.equal(prefs.theme, 'pixel-retro', 'wiping stats must not reset the theme');
    assert.equal(prefs.sound, false);
    assert.equal(prefs.lastDifficulty, 'hard');
  });
});

describe('preferences', () => {
  test('setPrefs merges rather than replaces', () => {
    setPrefs({ theme: 'pixel-retro' });
    setPrefs({ sound: false });

    const prefs = getPrefs();
    assert.equal(prefs.theme, 'pixel-retro', 'the second write must not drop the first');
    assert.equal(prefs.sound, false);
  });

  test('setPrefs returns the merged result', () => {
    assert.equal(setPrefs({ theme: 'earthy-boho' }).theme, 'earthy-boho');
  });

  test('survives a reload', () => {
    setPrefs({ lastDifficulty: 'hard', lastMode: 'letters' });
    assert.ok(handle.fake.getItem(NAMESPACE + PREFS_KEY));
    assert.equal(getPrefs().lastDifficulty, 'hard');
    assert.equal(getPrefs().lastMode, 'letters');
  });

  test('sanitises a nonsense theme back to "follow the OS"', () => {
    handle.fake.setItem(NAMESPACE + PREFS_KEY, JSON.stringify({ theme: 'neon' }));
    assert.equal(getPrefs().theme, null);
  });

  test('coerces a board or mode key that no longer exists', () => {
    handle.fake.setItem(NAMESPACE + PREFS_KEY, JSON.stringify({
      lastDifficulty: 'nightmare',
      lastMode: 'hieroglyphs'
    }));

    const prefs = getPrefs();
    assert.equal(prefs.lastDifficulty, DEFAULT_DIFFICULTY, 'a stale key must not crash the selector');
    assert.equal(prefs.lastMode, DEFAULT_MODE);
  });
});

describe('corrupted records', () => {
  test('unparseable JSON falls back to defaults', () => {
    handle.fake.setItem(NAMESPACE + STATS_KEY, '{not json at all');
    assert.equal(getStats().totalGames, 0);
    assert.deepEqual(getPrefs().theme, null);
  });

  test('a stored non-object falls back to defaults', () => {
    handle.fake.setItem(NAMESPACE + STATS_KEY, '42');
    assert.equal(getStats().totalGames, 0);
  });

  test('wrongly-typed fields are repaired, keeping what is salvageable', () => {
    handle.fake.setItem(NAMESPACE + STATS_KEY, JSON.stringify({
      totalGames: 3,
      totalMoves: 21,
      history: 'not an array',
      byDifficulty: 5,
      bests: null
    }));

    const stats = getStats();
    assert.deepEqual(stats.history, [], 'a bad history must not break .map()');
    assert.deepEqual(stats.byDifficulty, {});
    assert.deepEqual(stats.bests, {});
    assert.equal(stats.totalGames, 3, 'the valid fields are kept');
    assert.equal(stats.totalMoves, 21);
  });

  test('a partial record from an older version gains the missing fields', () => {
    handle.fake.setItem(NAMESPACE + STATS_KEY, JSON.stringify({ totalGames: 2 }));
    const stats = getStats();
    assert.equal(stats.totalGames, 2);
    assert.equal(stats.totalMoves, 0);
    assert.deepEqual(stats.history, []);
  });

  test('recording a game on top of a corrupted record still works', () => {
    handle.fake.setItem(NAMESPACE + STATS_KEY, '{broken');
    recordGame(game());
    assert.equal(getStats().totalGames, 1);
  });
});

describe('when storage is unavailable', () => {
  test('falls back to memory when writes are rejected', () => {
    handle.restore();
    handle = withFakeStorage({ failOnWrite: true });
    _resetMemory();

    assert.equal(isPersistent(), false, 'the UI needs to know stats will not survive');

    recordGame(game());
    assert.equal(getStats().totalGames, 1, 'the game keeps working in-session');
    assert.equal(handle.fake.length, 0, 'nothing reached the real store');
  });

  test('falls back to memory when there is no localStorage at all', () => {
    handle.restore();
    const previous = globalThis.localStorage;
    const previousWarn = console.warn;
    delete globalThis.localStorage;
    console.warn = () => {};
    _resetMemory();

    try {
      assert.equal(isPersistent(), false);
      setPrefs({ theme: 'pixel-retro' });
      assert.equal(getPrefs().theme, 'pixel-retro');
    } finally {
      if (previous !== undefined) {
        Object.defineProperty(globalThis, 'localStorage', {
          value: previous, writable: true, configurable: true
        });
      }
      console.warn = previousWarn;
      handle = withFakeStorage();
    }
  });

  test('memory is per-session — a reset wipes it', () => {
    handle.restore();
    handle = withFakeStorage({ failOnWrite: true });
    _resetMemory();

    recordGame(game());
    assert.equal(getStats().totalGames, 1);
    _resetMemory();
    assert.equal(getStats().totalGames, 0);
  });
});
