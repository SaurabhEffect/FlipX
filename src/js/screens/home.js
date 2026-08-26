/* screens/home.js — the landing screen. */

import { on } from '../ui/dom.js';
import { showScreen } from '../ui/screens.js';

export function init({ navigate }) {
  on('#home-start', 'click', () => navigate('select'));
  on('#home-stats', 'click', () => navigate('stats'));
}

export function show() {
  showScreen('home');
}
