/* core/deck.js — building and shuffling a deck of cards. */

import { getDifficulty, getMode } from './config.js';

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createDeck(difficultyKey, modeKey, random = Math.random) {
  const difficulty = getDifficulty(difficultyKey);
  const mode = getMode(modeKey);
  const cells = difficulty.cols * difficulty.rows;

  if (cells !== difficulty.pairs * 2) throw new Error(`Board "${difficultyKey}" has ${cells} cells but needs ${difficulty.pairs * 2}.`);
  const faces = mode.values(difficulty.pairs);
  if (faces.length < difficulty.pairs) throw new Error(`Mode "${modeKey}" supplies only ${faces.length} faces but ${difficulty.pairs} are needed.`);
  const cards = [];
  faces.forEach((value, pairId) => {
    cards.push({ pairId, value });
    cards.push({ pairId, value });
  });

  return shuffle(cards, random).map((card, index) => ({
    ...card,
    index,
    flipped: false,
    matched: false
  }));
}
