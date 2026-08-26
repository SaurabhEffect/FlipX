/* core/rules.js — read-only questions about a game state. */
export const MAX_FLIPPED = 2;

export function isValidMove(state, index) {
  if (!state.isActive) return false;
  if (state.flipped.length >= MAX_FLIPPED) return false;
  const card = state.cards[index];
  if (!card) return false;
  if (card.flipped || card.matched) return false;
  return true;
}

export function isPairMatch(state) {
  if (state.flipped.length !== MAX_FLIPPED) return false;
  const [first, second] = state.flipped;
  return state.cards[first].pairId === state.cards[second].pairId;
}

export function isGameWon(state) {
  return state.cards.length > 0 && state.matchedPairs * 2 === state.cards.length;
}

export function isAwaitingResolution(state) {
  return state.flipped.length === MAX_FLIPPED;
}
