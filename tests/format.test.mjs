/* tests/format.test.mjs — presentation helpers. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, formatDateTime, pluralise } from '../src/js/utils/format.js';

describe('formatTime', () => {
  test('pads both fields to two digits', () => {
    assert.equal(formatTime(0), '00:00');
    assert.equal(formatTime(9), '00:09');
    assert.equal(formatTime(59), '00:59');
  });

  test('rolls over into minutes', () => {
    assert.equal(formatTime(60), '01:00');
    assert.equal(formatTime(95), '01:35');
    assert.equal(formatTime(3599), '59:59');
  });

  test('lets the minutes field grow past an hour rather than wrapping', () => {
    assert.equal(formatTime(3600), '60:00');
    assert.equal(formatTime(3661), '61:01');
  });

  test('truncates fractional seconds', () => {
    assert.equal(formatTime(30.9), '00:30');
  });

  test('clamps negatives to zero', () => {
    assert.equal(formatTime(-5), '00:00');
    assert.equal(formatTime(-3600), '00:00');
  });

  test('survives missing and non-numeric input', () => {
    assert.equal(formatTime(undefined), '00:00');
    assert.equal(formatTime(null), '00:00');
    assert.equal(formatTime(NaN), '00:00');
    assert.equal(formatTime(Infinity), '00:00');
    assert.equal(formatTime('nonsense'), '00:00');
  });

  test('accepts a numeric string, since stored values round-trip as JSON', () => {
    assert.equal(formatTime('95'), '01:35');
  });
});

describe('formatDateTime', () => {
  test('renders a real timestamp as a short string', () => {
    const out = formatDateTime(Date.UTC(2026, 7, 26, 16, 16));
    assert.equal(typeof out, 'string');
    assert.ok(out.length > 0);
    assert.doesNotMatch(out, /NaN|Invalid/);
  });

  test('returns a dash for anything unparseable', () => {
    assert.equal(formatDateTime(NaN), '—');
    assert.equal(formatDateTime(undefined), '—');
    assert.equal(formatDateTime('not a date'), '—');
  });
});

describe('pluralise', () => {
  test('uses the singular for exactly one', () => {
    assert.equal(pluralise(1, 'move'), '1 move');
    assert.equal(pluralise(1, 'game'), '1 game');
  });

  test('uses the plural for everything else', () => {
    assert.equal(pluralise(0, 'move'), '0 moves');
    assert.equal(pluralise(2, 'move'), '2 moves');
    assert.equal(pluralise(17, 'pair'), '17 pairs');
  });

  test('takes an irregular plural', () => {
    assert.equal(pluralise(2, 'try', 'tries'), '2 tries');
    assert.equal(pluralise(1, 'try', 'tries'), '1 try');
  });
});
