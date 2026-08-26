/* screens/stats.js — the lifetime dashboard. */

import { DIFFICULTIES, MODES } from '../core/config.js';
import { announce, escapeHtml, need, setHtml, setText } from '../ui/dom.js';
import { showScreen } from '../ui/screens.js';
import { getStats, isPersistent, resetStats } from '../data/storage.js';
import { formatDateTime, formatTime, pluralise } from '../utils/format.js';

const HISTORY_SHOWN = 6;

export function init(_deps) {
}

export function show() {
  const stats = getStats();
  renderSummary(stats);
  renderBoardTable(stats);
  renderHistory(stats);
  renderResetIdle();
  setText('#stats-note', isPersistent()
    ? ''
    : 'Storage is unavailable in this browser, so these numbers last only until you close the tab.');
  showScreen('stats');
}

function renderSummary(stats) {
  const bests = Object.values(stats.bests).map((best) => best.timeSeconds);
  setText('#stat-games', stats.totalGames);
  setText('#stat-moves', stats.totalMoves);
  setText('#stat-best', bests.length ? formatTime(Math.min(...bests)) : '—');
}

function renderBoardTable(stats) {
  setHtml('#stat-table', Object.values(DIFFICULTIES).map((board) => {
    const row = stats.byDifficulty[board.key];
    if (!row || !row.played) {
      return `<tr>
        <td>${escapeHtml(board.name)}</td>
        <td>0</td><td>—</td><td>—</td><td>—</td>
      </tr>`;
    }
    return `<tr>
      <td>${escapeHtml(board.name)}</td>
      <td>${row.played}</td>
      <td>${formatTime(row.bestTime)}</td>
      <td>${formatTime(Math.round(row.totalTime / row.played))}</td>
      <td>${row.bestMoves}</td>
    </tr>`;
  }).join(''));
}

function renderHistory(stats) {
  if (!stats.history.length) {
    setHtml('#stat-history', '<li class="muted">No games yet. Finish one and it will appear here.</li>');
    return;
  }

  setHtml('#stat-history', stats.history.slice(0, HISTORY_SHOWN).map((game) => {
    const board = DIFFICULTIES[game.difficulty];
    const faceSet = MODES[game.mode];
    const boardName = board ? board.name : game.difficulty;
    const modeName = faceSet ? faceSet.name : game.mode;

    return `<li>
      <span class="h-time">${formatTime(game.timeSeconds)}</span>
      <span class="muted">${escapeHtml(boardName)} · ${escapeHtml(modeName)} · ${escapeHtml(pluralise(game.moves, 'move'))}</span>
      <span class="h-when">${escapeHtml(formatDateTime(game.date))}</span>
    </li>`;
  }).join(''));
}

function renderResetIdle() {
  const wrap = need('#stat-reset-wrap');
  wrap.innerHTML = '<button class="btn btn--danger btn--sm" type="button">Reset all stats</button>';
  wrap.querySelector('button').addEventListener('click', renderResetConfirm);
}

function renderResetConfirm() {
  const wrap = need('#stat-reset-wrap');
  wrap.innerHTML = `
    <span class="tiny">Delete every game record? This cannot be undone.</span>
    <button class="btn btn--danger btn--sm" type="button" data-confirm="yes">Yes, reset</button>
    <button class="btn btn--ghost btn--sm" type="button" data-confirm="no">Cancel</button>`;

  wrap.querySelector('[data-confirm="yes"]').addEventListener('click', () => {
    resetStats();
    announce('All stats cleared.');
    show();
  });
  wrap.querySelector('[data-confirm="no"]').addEventListener('click', renderResetIdle);
}
