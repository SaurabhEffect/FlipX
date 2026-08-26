/* screens/select.js — choosing a board and a card set. */

import { DIFFICULTIES, MODES, getDifficulty, getMode } from '../core/config.js';
import { delegate, escapeHtml, on, qs, setHtml, setText } from '../ui/dom.js';
import { showScreen } from '../ui/screens.js';
import { glyphMarkup } from '../ui/glyphs.js';
import { getBest, getPrefs, setPrefs } from '../data/storage.js';
import { formatTime, pluralise } from '../utils/format.js';

let difficulty = 'medium';
let mode = 'glyphs';

export function init({ navigate }) {
  const prefs = getPrefs();
  difficulty = prefs.lastDifficulty;
  mode = prefs.lastMode;
  renderChips();
  delegate('#diff-chips', 'click', '[data-difficulty]', (chip) => {
    difficulty = chip.dataset.difficulty;
    syncSelection();
  });
  delegate('#mode-chips', 'click', '[data-mode]', (chip) => {
    mode = chip.dataset.mode;
    syncSelection();
  });

  on('#select-start', 'click', () => {
    setPrefs({ lastDifficulty: difficulty, lastMode: mode });
    navigate('game', { difficulty, mode });
  });
}

export function show() {
  syncSelection();
  showScreen('select');
}

function renderChips() {
  setHtml('#diff-chips', Object.values(DIFFICULTIES).map((board) => `
    <button class="chip" type="button" data-difficulty="${escapeHtml(board.key)}" aria-pressed="false">
      <span class="chip-name">${escapeHtml(board.name)}</span>
      <span class="chip-sub">${escapeHtml(board.label)}</span>
    </button>`).join(''));

  setHtml('#mode-chips', Object.values(MODES).map((faceSet) => {
    const sample = faceSet.render === 'glyph'
      ? glyphMarkup(faceSet.sample)
      : escapeHtml(faceSet.sample);
    return `
    <button class="chip" type="button" data-mode="${escapeHtml(faceSet.key)}" aria-pressed="false">
      <span class="chip-sample" aria-hidden="true">${sample}</span>
      <span class="chip-name">${escapeHtml(faceSet.name)}</span>
    </button>`;
  }).join(''));
}

function syncSelection() {
  for (const chip of document.querySelectorAll('[data-difficulty]')) {
    chip.setAttribute('aria-pressed', String(chip.dataset.difficulty === difficulty));
  }
  for (const chip of document.querySelectorAll('[data-mode]')) {
    chip.setAttribute('aria-pressed', String(chip.dataset.mode === mode));
  }

  const board = getDifficulty(difficulty);
  const faceSet = getMode(mode);
  const best = getBest(difficulty, mode);

  setText('#select-best', best
    ? `Best on ${board.name} · ${faceSet.name}: ${formatTime(best.timeSeconds)} in ${pluralise(best.moves, 'move')}`
    : `No record yet on ${board.name} · ${faceSet.name}`);

  const start = qs('#select-start');
  if (start) start.textContent = `Play ${board.name}`;
}
