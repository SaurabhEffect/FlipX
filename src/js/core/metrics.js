/* core/metrics.js — turning a finished game into numbers and a verdict. */

import { formatTime } from '../utils/format.js';

export function getMetrics(state, now = Date.now()) {
  const start = state.startTime === null ? now : state.startTime;
  const end = state.endTime === null ? now : state.endTime;
  return {
    timeSeconds: Math.max(0, Math.round((end - start) / 1000)),
    moves: state.moves,
    pairs: state.matchedPairs,
    totalPairs: state.cards.length / 2,
    accuracy: state.moves > 0 ? Math.round((state.matchedPairs / state.moves) * 100) : 0
  };
}

export function compare(current, best) {
  if (!best) {
    return {
      status: 'first',
      delta: 0,
      title: 'Baseline set',
      body: 'First finish on this board. From here on you have something to beat.'
    };
  }
  const delta = best.timeSeconds - current.timeSeconds;
  if (delta > 0) {
    return {
      status: 'record',
      delta,
      title: 'New record',
      body: `${formatTime(delta)} faster than your previous best of ${formatTime(best.timeSeconds)}.`
    };
  }

  if (delta === 0) {
    return {
      status: 'tie',
      delta: 0,
      title: 'Dead heat',
      body: `Exactly your best time of ${formatTime(best.timeSeconds)}.`
    };
  }

  return {
    status: 'slower',
    delta,
    title: 'Not quite',
    body: `${formatTime(-delta)} off your best of ${formatTime(best.timeSeconds)}. Go again.`
  };
}

export function perfectMoves(totalPairs) {
  return totalPairs;
}
