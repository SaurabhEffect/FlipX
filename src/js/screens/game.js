/* screens/game.js — the board. */

import { TIMING, getDifficulty, getMode } from '../core/config.js';
import { createGameState, flipCard, matchPair, missPair, endGame } from '../core/state.js';
import { isValidMove, isPairMatch, isGameWon } from '../core/rules.js';
import { getMetrics, compare } from '../core/metrics.js';
import { announce, delegate, escapeHtml, need, on, setHtml, setText } from '../ui/dom.js';
import { showScreen } from '../ui/screens.js';
import { glyphMarkup } from '../ui/glyphs.js';
import { playFlip, playMatch, playMiss, playWin } from '../ui/sound.js';
import { getBest, recordGame } from '../data/storage.js';
import { formatTime } from '../utils/format.js';

const TIMER_TICK_MS = 250;

let state = null;
let locked = false;
let generation = 0;
let timerId = null;

let navigate = () => {};

export function init(deps) {
  navigate = deps.navigate;
  delegate('#grid', 'click', '.tile', (tile) => {
    onTileActivated(Number(tile.dataset.index));
  });
  on('#game-quit', 'click', () => {
    abandon();
    navigate('select');
  });
}

export function start({ difficulty, mode }) {
  abandon();
  try {
    state = createGameState(difficulty, mode);
  } catch (error) {
    console.error('FlipX: could not start that board.', error);
    announce('That board could not be started.');
    navigate('select');
    return;
  }
  const board = getDifficulty(difficulty);
  const faceSet = getMode(mode);
  setText('#game-label', `${board.name} · ${faceSet.name}`);
  setText('#hud-time', formatTime(0));
  const grid = need('#grid');
  const colsSm = Math.min(board.cols, 4);
  grid.style.setProperty('--cols', String(board.cols));
  grid.style.setProperty('--rows', String(board.rows));
  grid.style.setProperty('--cols-sm', String(colsSm));
  grid.style.setProperty('--rows-sm', String(Math.ceil((board.cols * board.rows) / colsSm)));
  grid.setAttribute('aria-label', `${board.name} board, ${board.pairs} pairs`);

  const isGlyph = faceSet.render === 'glyph';
  setHtml('#grid', state.cards.map((card) => tileMarkup(card, isGlyph)).join(''));
  renderHud();
  showScreen('game');
  announce(`${board.name} board ready. ${board.pairs} pairs. The clock starts on your first card.`);
}

export function abandon() {
  generation += 1;
  locked = false;
  stopTimer();
}

/* ------------------------------------------------------------------- input */

function onTileActivated(index) {
  if (locked || !state) return;
  if (!isValidMove(state, index)) return;
  const isFirstEver = state.startTime === null;
  state = flipCard(state, index);
  if (isFirstEver) startTimer();
  playFlip();
  renderTiles();
  if (state.flipped.length === 2) resolve();
}

function resolve() {
  locked = true;
  const era = generation;
  const pair = [...state.flipped];
  const matched = isPairMatch(state);

  if (matched) {
    playMatch();
    announce('Match');
    setTimeout(() => {
      if (era !== generation) return;
      state = matchPair(state);
      renderTiles();
      renderHud();
      if (isGameWon(state)) finish();
      else locked = false;
    }, TIMING.matchPause);
    return;
  }

  playMiss();
  announce('No match');
  for (const index of pair) {
    need('#grid').children[index]?.classList.add('is-miss');
  }
  setTimeout(() => {
    if (era !== generation) return;
    state = missPair(state);
    renderTiles();
    renderHud();
    locked = false;
  }, TIMING.flipBack);
}

function finish() {
  stopTimer();
  const era = generation;
  state = endGame(state);
  const metrics = getMetrics(state);
  setText('#hud-time', formatTime(metrics.timeSeconds));
  const best = getBest(state.difficulty, state.mode);
  const verdict = compare(metrics, best);

  recordGame({
    difficulty: state.difficulty,
    mode: state.mode,
    timeSeconds: metrics.timeSeconds,
    moves: metrics.moves,
    accuracy: metrics.accuracy
  });

  playWin();
  announce(`Board cleared in ${formatTime(metrics.timeSeconds)} and ${metrics.moves} moves. ${verdict.title}.`);

  const payload = { difficulty: state.difficulty, mode: state.mode, metrics, verdict };
  setTimeout(() => {
    if (era !== generation) return;
    locked = false;
    navigate('result', payload);
  }, TIMING.winPause);
}

/* ----------------------------------------------------------------- rendering */

function tileMarkup(card, isGlyph) {
  const back = isGlyph
    ? glyphMarkup(card.value)
    : `<span class="tile-value">${escapeHtml(card.value)}</span>`;

  return `<button class="tile" type="button" data-index="${card.index}" aria-label="Card ${card.index + 1}, face down">
    <span class="tile-inner">
      <span class="face face--front" aria-hidden="true"></span>
      <span class="face face--back" aria-hidden="true">${back}</span>
    </span>
  </button>`;
}

function renderTiles() {
  const tiles = need('#grid').children;
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const card = state.cards[i];
    const faceUp = card.flipped || card.matched;
    tile.className = [
      'tile',
      faceUp ? 'is-flipped' : '',
      card.matched ? 'is-matched' : '',
      faceUp ? 'is-locked' : ''
    ].filter(Boolean).join(' ');
    tile.setAttribute('aria-disabled', String(faceUp));
    tile.setAttribute('aria-label', card.matched
      ? `Card ${i + 1}, ${card.value}, matched`
      : card.flipped
        ? `Card ${i + 1}, ${card.value}`
        : `Card ${i + 1}, face down`);
  }
}

function renderHud() {
  setText('#hud-moves', state.moves);
  setText('#hud-pairs', `${state.matchedPairs}/${state.cards.length / 2}`);
}

/* -------------------------------------------------------------------- clock */

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    if (!state?.startTime) return;
    setText('#hud-time', formatTime((Date.now() - state.startTime) / 1000));
  }, TIMER_TICK_MS);
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}
