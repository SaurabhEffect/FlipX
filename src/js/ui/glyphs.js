/* ui/glyphs.js — the card-face artwork. */

function px(rows) {
  const height = rows.length;
  const width = Math.max(...rows.map((row) => row.length));
  let rects = '';
  for (let y = 0; y < height; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== ' ') rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  return `<svg viewBox="0 0 ${width} ${height}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

function line(body) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const PIXEL = {
  leaf: px([
    '  ####  ',
    ' ###### ',
    ' ###### ',
    ' ###### ',
    '  ####  ',
    '   ##   ',
    '   ##   ',
    '   ##   '
  ]),
  wave: px([
    '        ',
    ' ## ##  ',
    '## ## ##',
    '        ',
    ' ## ##  ',
    '## ## ##',
    '        ',
    ' ## ##  '
  ]),
  sun: px([
    '#  ##  #',
    ' # ## # ',
    '  ####  ',
    '########',
    '########',
    '  ####  ',
    ' # ## # ',
    '#  ##  #'
  ]),
  moon: px([
    '  ###   ',
    ' ##     ',
    '##      ',
    '##      ',
    '##      ',
    '##      ',
    ' ##     ',
    '  ###   '
  ]),
  mountain: px([
    '        ',
    '   ##   ',
    '  ####  ',
    '  ####  ',
    ' ###### ',
    ' ###### ',
    '########',
    '########'
  ]),
  vase: px([
    ' ###### ',
    '  ####  ',
    '  ####  ',
    ' ###### ',
    '########',
    '########',
    '########',
    ' ###### '
  ]),
  sprout: px([
    '   ##   ',
    '#  ##  #',
    '## ## ##',
    ' ###### ',
    '   ##   ',
    '   ##   ',
    '   ##   ',
    '  ####  '
  ]),
  flower: px([
    '  ####  ',
    ' #    # ',
    '#  ##  #',
    '# #### #',
    '# #### #',
    '#  ##  #',
    ' #    # ',
    '  ####  '
  ]),
  fish: px([
    '        ',
    '  ####  ',
    ' ##### #',
    '########',
    '########',
    ' ##### #',
    '  ####  ',
    '        '
  ]),
  bird: px([
    '        ',
    '#      #',
    '##    ##',
    ' ##  ## ',
    '  ####  ',
    '   ##   ',
    '        ',
    '        '
  ]),
  shell: px([
    '   ##   ',
    '  #  #  ',
    ' # ## # ',
    ' #####  ',
    '# #### #',
    '########',
    '########',
    ' ###### '
  ]),
  spiral: px([
    '########',
    '#      #',
    '# #### #',
    '# #  # #',
    '# # ## #',
    '# #    #',
    '# ######',
    '#       '
  ])
};

const LINE = {
  leaf:     line('<path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14Z"/><path d="M5 19 15 9"/>'),
  wave:     line('<path d="M3 9c3-3 5-3 8 0s5 3 8 0"/><path d="M3 15c3-3 5-3 8 0s5 3 8 0"/>'),
  sun:      line('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  moon:     line('<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10Z"/>'),
  mountain: line('<path d="M3 19 10 8l4 6 3-5 5 10Z"/>'),
  vase:     line('<path d="M8 4h8"/><path d="M8 4c0 2 1 3 1 4 0 2-4 3-4 8a7 7 0 0 0 14 0c0-5-4-6-4-8 0-1 1-2 1-4"/>'),
  sprout:   line('<path d="M12 21v-8"/><path d="M12 13C12 9 9 7 5 7c0 4 3 6 7 6Z"/><path d="M12 13c0-3 3-5 7-5 0 3-3 5-7 5Z"/>'),
  flower:   line('<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C12 6 10 4 12 2c2 2 0 4 0 7.5M12 14.5c0 3.5-2 5.5 0 7.5 2-2 0-4 0-7.5M9.5 12C6 12 4 14 2 12c2-2 4 0 7.5 0M14.5 12c3.5 0 5.5-2 7.5 0-2 2-4 0-7.5 0"/>'),
  fish:     line('<path d="M3 12c4-5 11-5 15 0-4 5-11 5-15 0Z"/><path d="M18 12c1-1.5 2-2.5 3-3v6c-1-.5-2-1.5-3-3Z"/><circle cx="8" cy="11" r=".8"/>'),
  bird:     line('<path d="M4 14c2.5 0 4-3 5.5-3S12 14 12 14"/><path d="M12 14s.5-3 2.5-3S18 14 20 14"/>'),
  shell:    line('<path d="M12 4C6 4 3 9 3 14c0 3 4 6 9 6s9-3 9-6c0-5-3-10-9-10Z"/><path d="M12 4v16M8 5 6 19M16 5l2 14"/>'),
  spiral:   line('<path d="M12 12a2 2 0 1 1 2 2 4 4 0 0 1-6-2 6 6 0 0 1 10-4"/>')
};

const FALLBACK_PIXEL = px([
  '########',
  '#      #',
  '#      #',
  '#      #',
  '#      #',
  '#      #',
  '#      #',
  '########'
]);
const FALLBACK_LINE = line('<rect x="4" y="4" width="16" height="16"/>');

export function glyphMarkup(id) {
  const pixel = PIXEL[id] ?? FALLBACK_PIXEL;
  const boho = LINE[id] ?? FALLBACK_LINE;
  return `<span class="glyph glyph--pixel" aria-hidden="true">${pixel}</span>` +
         `<span class="glyph glyph--boho" aria-hidden="true">${boho}</span>`;
}
