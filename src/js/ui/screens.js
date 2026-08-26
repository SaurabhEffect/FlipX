/* ui/screens.js — which section is visible. */

import { need } from './dom.js';
export const SCREEN_NAMES = Object.freeze(['home', 'select', 'game', 'result', 'stats']);
const ACTIVE_CLASS = 'is-active';
let current = null;

export function showScreen(name) {
  if (!SCREEN_NAMES.includes(name)) throw new Error(`FlipX: unknown screen "${name}". Expected one of: ${SCREEN_NAMES.join(', ')}`);
  for (const candidate of SCREEN_NAMES) {
    need(`#screen-${candidate}`).classList.toggle(ACTIVE_CLASS, candidate === name);
  }
  current = name;
  globalThis.scrollTo?.({ top: 0, behavior: 'auto' });
}

export function getCurrentScreen() {
  return current;
}
