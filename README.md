# FlipX

A memory card matching game. Flip two cards, find the pair, beat your own clock.

Three board sizes, three card sets, a timer, a move counter, accuracy, two
hand-built themes (pixel-retro and earthy-boho), and lifetime stats kept in the
browser. No framework, no build step, no dependencies, no server.

---

## Project structure

```
FlipX/
├── index.html              markup shell only; no styles, no logic, no text content beyond labels
├── package.json            no dependencies; exists for "type": "module" and two scripts
├── README.md
├── .gitignore
│
├── src/
│   ├── css/                loaded in this order; each layer may only use tokens from the one above
│   │   ├── tokens.css      colour, type, borders, motion — both themes. The only file with hex values
│   │   ├── base.css        reset, typography, one-viewport shell, focus rings, reduced-motion
│   │   ├── components.css  reusable pieces: buttons, chips, cards, pills, tiles, tables, HUD
│   │   └── screens.css     per-screen layout only
│   │
│   └── js/
│       ├── main.js         composition root: boots, owns the route table, injects `navigate`
│       │
│       ├── core/           pure game logic; no DOM, no storage, no timers, no randomness it does not own
│       │   ├── config.js   boards, card sets, animation timings; frozen data plus safe lookups
│       │   ├── deck.js     `shuffle`, `createDeck`, pairs by `pairId`
│       │   ├── rules.js    predicates: `isValidMove`, `isPairMatch`, `isGameWon`
│       │   ├── state.js    transitions: `flipCard`, `matchPair`, `missPair`, `resolvePair`, `endGame`
│       │   └── metrics.js  derived numbers and the record comparison
│       │
│       ├── data/
│       │   └── storage.js  the only module that touches localStorage; falls back to memory
│       │
│       ├── ui/             generic DOM plumbing, no game rules
│       │   ├── dom.js      query, set text, delegate events, announce to screen readers
│       │   ├── screens.js  which `<section>` is visible
│       │   ├── theme.js    applies `data-theme` to <html> — pixel-retro or earthy-boho
│       │   ├── glyphs.js   card-face artwork: a pixel SVG and a line-art SVG per subject
│       │   ├── icons.js    the top-bar theme and sound icons, drawn per theme
│       │   ├── sound.js    Web Audio blips; no audio files shipped
│       │   └── topbar.js   the theme and sound buttons, wired to stored preferences
│       │
│       ├── screens/        one module per screen; each exports `init({ navigate })` and `show()`
│       │   ├── home.js
│       │   ├── select.js   board and card-set chips, rendered from config
│       │   ├── game.js     the board — owns the clock, delays, input lock and grid DOM
│       │   ├── result.js   the scoreboard; purely presentational
│       │   └── stats.js    lifetime dashboard with a two-step reset
│       │
│       └── utils/
│           └── format.js   `formatTime`, `formatDateTime`, `pluralise`
│
└── tests/                  node:test suites, one per logic module
   ├── helpers.mjs         fixtures, a seeded random source, a fake localStorage
   ├── structure.test.mjs  the architecture rules, checked against the source tree
   └── *.test.mjs

```


Two smaller decisions worth knowing about:

- **`assertBoardMath()` runs once at boot.** If a board's `cols × rows` ever
  stops equalling `pairs × 2`, or a card set cannot fill the largest board, the
  app refuses to start instead of rendering a broken grid. A misconfiguration
  fails loudly and immediately.
- **The game screen carries a `generation` counter.** Quitting or restarting
  increments it, and every delayed callback checks it before running, so a
  timeout scheduled by the previous game cannot mutate the new one.



## Data stored locally

Two keys under a `flipx_` namespace, both readable in DevTools:

- `flipx_stats` — lifetime games and moves, per-board aggregates, best time per
  board *and* card set, and the last 20 games
- `flipx_prefs` — theme, sound, and the board and card set last chosen

Nothing leaves the browser. "Reset stats" on the stats screen clears the first
key and leaves preferences alone.

## Contributing

There is no toolchain to install:

```bash
git clone <this repo>
cd FlipX
npm test        # should print 153 passing
npm start       # then open the printed URL
```

If you add or change game logic, add the test alongside it in `tests/` — and keep
`core/` and `utils/` free of the DOM, so those tests stay able to run in Node.
`tests/structure.test.mjs` will tell you if a new import breaks the layering.

## Author
Made with love by Saurabh.
