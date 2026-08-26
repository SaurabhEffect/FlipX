/* ui/theme.js — applying the colour theme. */

const ATTRIBUTE = 'data-theme';
const DEFAULT_THEME = 'pixel-retro';

export function getSystemTheme() {
  return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'pixel-retro' : 'earthy-boho';
}

export function getTheme() {
  return document.documentElement.getAttribute(ATTRIBUTE) === 'earthy-boho' ? 'earthy-boho' : 'pixel-retro';
}

export function applyTheme(theme) {
  document.documentElement.setAttribute(ATTRIBUTE, theme === 'earthy-boho' ? 'earthy-boho' : DEFAULT_THEME);
}

export function toggleTheme() {
  const next = getTheme() === 'earthy-boho' ? 'pixel-retro' : 'earthy-boho';
  applyTheme(next);
  return next;
}
