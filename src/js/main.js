/**
 * main.js — the composition root.
 *   main.js
 *     └─▶ screens/*      one controller per screen
 *           ├─▶ core/*   pure game logic — no DOM, no storage, no timers
 *           ├─▶ data/*   the only place localStorage is touched
 *           ├─▶ ui/*     DOM helpers, routing, theme, sound
 *           └─▶ utils/*  formatting
 */

import { assertBoardMath } from './core/config.js';
import { announce, delegate, qs } from './ui/dom.js';
import { initTopbar } from './ui/topbar.js';
import { isPersistent } from './data/storage.js';

import * as home from './screens/home.js';
import * as select from './screens/select.js';
import * as game from './screens/game.js';
import * as result from './screens/result.js';
import * as stats from './screens/stats.js';

const ROUTES = {
  home: () => home.show(),
  select: () => { game.abandon(); select.show(); },
  game: (payload) => game.start(payload),
  result: (payload) => result.show(payload),
  stats: () => { game.abandon(); stats.show(); }
};

function navigate(name, payload) {
  const route = ROUTES[name];
  if (!route) throw new Error(`FlipX: no route named "${name}".`);
  route(payload);
}

function boot() {  
  assertBoardMath();
  initTopbar();
  const deps = { navigate };
  for (const screen of [home, select, game, result, stats]) {
    screen.init(deps);
  }
  delegate('body', 'click', '[data-navigate]', (element) => {
    navigate(element.dataset.navigate);
  });
  navigate('home');
  if (!isPersistent()) {
    console.warn('FlipX: localStorage is unavailable — stats will not survive a reload.');
    announce('Storage is unavailable, so stats will only last for this session.');
  }
}

try {
  boot();
} catch (error) {
  console.error('FlipX failed to start.', error);
  const app = qs('.app');
  if (app) {
    app.innerHTML = `<div class="card" role="alert" style="margin-top:40px">
      <h2 style="font-size:19px;margin-bottom:8px">FlipX could not start</h2>
      <p class="muted">${error instanceof Error ? error.message : 'Unknown error'}</p>
      <p class="tiny" style="margin-top:12px">Open the browser console for the full trace. If you opened
      index.html directly from your file system, serve the folder over HTTP instead — ES modules will not
      load from a file:// URL.</p>
    </div>`;
  }
}
