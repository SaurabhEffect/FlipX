/* screens/result.js — the scoreboard after a board is cleared. */

import { getDifficulty, getMode } from '../core/config.js';
import { need, on, setText } from '../ui/dom.js';
import { showScreen } from '../ui/screens.js';
import { formatTime, pluralise } from '../utils/format.js';

let last = null;

export function init({ navigate }) {
  on('#result-again', 'click', () => {
    if (last) navigate('game', { difficulty: last.difficulty, mode: last.mode });
  });
}
export function show(payload) {
  last = payload;
  const { difficulty, mode, metrics, verdict } = payload;
  setText('#result-board', `${getDifficulty(difficulty).name} · ${getMode(mode).name}`);
  setText('#result-time', formatTime(metrics.timeSeconds));
  setText('#result-moves', pluralise(metrics.moves, 'move'));
  setText('#result-accuracy', `${metrics.accuracy}% accuracy`);
  setText('#result-verdict-title', verdict.title);
  setText('#result-verdict-body', verdict.body);
  need('#result-verdict').className = [
    'verdict',
    verdict.status === 'record' ? 'is-record' : '',
    verdict.status === 'slower' ? 'is-slower' : ''
  ].filter(Boolean).join(' ');
  showScreen('result');
}
