/* ui/topbar.js — the two persistent controls above every screen. */

import { need, on, setHtml } from './dom.js';
import { applyTheme, getSystemTheme, getTheme, toggleTheme } from './theme.js';
import { themeToggleIcon, soundIcon } from './icons.js';
import { playFlip, setSoundEnabled } from './sound.js';
import { getPrefs, setPrefs } from '../data/storage.js';

export function initTopbar() {
  const prefs = getPrefs();
  applyTheme(prefs.theme ?? getSystemTheme());
  renderThemeButton();
  setSoundEnabled(prefs.sound);
  renderSoundButton(prefs.sound);
  on('#theme-btn', 'click', () => {
    const next = toggleTheme();
    setPrefs({ theme: next });
    renderThemeButton();
    renderSoundButton(getPrefs().sound);
  });

  on('#sound-btn', 'click', () => {
    const next = !getPrefs().sound;
    setPrefs({ sound: next });
    setSoundEnabled(next);
    renderSoundButton(next);
    if (next) playFlip();
  });
}

function renderThemeButton() {
  const theme = getTheme();
  setHtml('#theme-btn', themeToggleIcon(theme));
  need('#theme-btn').setAttribute('aria-label', theme === 'earthy-boho'
    ? 'Switch to pixel-retro theme'
    : 'Switch to earthy-boho theme');
}

function renderSoundButton(soundOn) {
  const button = need('#sound-btn');
  setHtml('#sound-btn', soundIcon(soundOn, getTheme()));
  button.setAttribute('aria-pressed', String(soundOn));
  button.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
}
