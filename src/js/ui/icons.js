/* ui/icons.js — the two top-bar control icons, per theme. */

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
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const PIXEL_MONITOR = px([
  '########',
  '#      #',
  '# #### #',
  '# #### #',
  '#      #',
  '########',
  '  ####  ',
  ' ###### '
]);
const LINE_LEAF = line('<path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14Z"/><path d="M5 19 15 9"/>');

const PIXEL_SOUND_ON = px([
  '    #   ',
  '   ##  #',
  '  ###   ',
  '####  # ',
  '####  # ',
  '  ###   ',
  '   ##  #',
  '    #   '
]);
const PIXEL_SOUND_OFF = px([
  '    #   ',
  '   ##   ',
  '  ### # ',
  '####  # ',
  '#### # #',
  '  ###  #',
  '   ## # ',
  '    #  #'
]);
const LINE_SOUND_ON = line('<path d="M4 9v6h3l5 4V5L7 9Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>');
const LINE_SOUND_OFF = line('<path d="M4 9v6h3l5 4V5L7 9Z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>');

export function themeToggleIcon(theme) {
  return theme === 'earthy-boho' ? PIXEL_MONITOR : LINE_LEAF;
}

export function soundIcon(on, theme) {
  if (theme === 'earthy-boho') return on ? LINE_SOUND_ON : LINE_SOUND_OFF;
  return on ? PIXEL_SOUND_ON : PIXEL_SOUND_OFF;
}
