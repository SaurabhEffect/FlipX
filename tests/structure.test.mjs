/* tests/structure.test.mjs — the architecture, as tests. */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const at = (...parts) => path.join(ROOT, ...parts);
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const read = (file) => readFileSync(file, 'utf8');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const JS = walk(at('src', 'js')).filter((f) => f.endsWith('.js'));
const CSS = walk(at('src', 'css')).filter((f) => f.endsWith('.css'));
const HTML = read(at('index.html'));
const MAIN = at('src', 'js', 'main.js');

const importsOf = (file) =>
  [...read(file).matchAll(/from\s+['"](\.[^'"]+)['"]/g)]
    .map((match) => path.resolve(path.dirname(file), match[1]));

const layerOf = (file) => {
  const dir = path.basename(path.dirname(file));
  return ['core', 'utils', 'data', 'ui', 'screens'].includes(dir) ? dir : 'main';
};

const codeLines = (file) =>
  read(file).split('\n').map((line) =>
    line.replace(/\/\/.*$/, '')
      .replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '""'))
    .map((line, i) => ({ line, number: i + 1 }))
    .filter(({ line }) => !/^\s*(\*|\/\*)/.test(line));

describe('module graph', () => {
  test('every relative import points at a file that exists', () => {
    for (const file of [...JS, ...walk(at('tests')).filter((f) => f.endsWith('.mjs'))]) {
      for (const target of importsOf(file)) {
        assert.ok(existsSync(target), `${rel(file)} imports ${rel(target)}, which does not exist`);
      }
    }
  });

  test('nothing imports a package — this project has no dependencies', () => {
    for (const file of JS) {
      for (const match of read(file).matchAll(/from\s+['"]([^.'"][^'"]*)['"]/g)) {
        assert.ok(match[1].startsWith('node:'), `${rel(file)} imports "${match[1]}"`);
      }
    }
  });

  test('every module is reachable from main.js — no orphans', () => {
    const seen = new Set();
    (function visit(file) {
      if (seen.has(file)) return;
      seen.add(file);
      importsOf(file).forEach(visit);
    })(MAIN);

    for (const file of JS) assert.ok(seen.has(file), `${rel(file)} is never imported`);
  });

  test('the graph is acyclic', () => {
    const state = new Map();
    const visit = (file, stack) => {
      if (state.get(file) === 'done') return;
      assert.notEqual(state.get(file), 'open',
        `import cycle: ${[...stack, file].map(rel).join(' → ')}`);
      state.set(file, 'open');
      importsOf(file).forEach((next) => visit(next, [...stack, file]));
      state.set(file, 'done');
    };
    JS.forEach((file) => visit(file, []));
  });

  test('imports only ever point downwards through the layers', () => {
    const allowed = {
      core: ['core', 'utils'],
      utils: ['utils'],
      data: ['core', 'utils'],
      ui: ['core', 'utils', 'data', 'ui'],
      screens: ['core', 'utils', 'data', 'ui'],
      main: ['core', 'utils', 'data', 'ui', 'screens']
    };

    for (const file of JS) {
      for (const target of importsOf(file)) {
        assert.ok(allowed[layerOf(file)].includes(layerOf(target)),
          `${rel(file)} (${layerOf(file)}) may not import ${rel(target)} (${layerOf(target)})`);
      }
    }
  });

  test('no screen imports another screen — they talk through navigate()', () => {
    for (const file of JS.filter((f) => layerOf(f) === 'screens')) {
      for (const target of importsOf(file)) {
        assert.notEqual(layerOf(target), 'screens',
          `${rel(file)} imports ${rel(target)}; route through main.js instead`);
      }
    }
  });
});

describe('purity of core/ and utils/', () => {
  test('no DOM, storage, timers or globals', () => {
    const banned = /\b(document|window|localStorage|sessionStorage|setTimeout|setInterval|requestAnimationFrame|navigator|alert|confirm)\b/;

    for (const file of JS.filter((f) => ['core', 'utils'].includes(layerOf(f)))) {
      for (const { line, number } of codeLines(file)) {
        const hit = line.match(banned);
        assert.equal(hit, null,
          `${rel(file)}:${number} references ${hit?.[1]} — core and utils must stay testable in Node`);
      }
    }
  });

  test('data/storage.js is the only module that touches localStorage', () => {
    for (const file of JS.filter((f) => !f.endsWith(path.join('data', 'storage.js')))) {
      for (const { line, number } of codeLines(file)) {
        assert.doesNotMatch(line, /\blocalStorage\b/,
          `${rel(file)}:${number} reaches for localStorage; go through data/storage.js`);
      }
    }
  });
});

describe('the JS ↔ HTML contract', () => {
  const htmlIds = [...HTML.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);

  test('index.html has no duplicate ids', () => {
    const dupes = htmlIds.filter((id, i) => htmlIds.indexOf(id) !== i);
    assert.deepEqual([...new Set(dupes)], []);
  });

  test('every id a module looks up exists in index.html', () => {
    for (const file of JS) {
      for (const match of read(file).matchAll(/['"`]#([A-Za-z][\w-]*)['"`]/g)) {
        assert.ok(htmlIds.includes(match[1]),
          `${rel(file)} looks up #${match[1]}, which index.html does not define`);
      }
    }
  });

  test('the screen sections match SCREEN_NAMES exactly', () => {
    const source = read(at('src', 'js', 'ui', 'screens.js'));
    const names = [...source.match(/SCREEN_NAMES[^\]]+\]/)[0].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const inHtml = htmlIds.filter((id) => id.startsWith('screen-')).map((id) => id.slice('screen-'.length));
    assert.deepEqual(inHtml, names, 'index.html and ui/screens.js disagree about the screens');
  });

  test('every navigation target is a real route', () => {
    const routes = [...read(MAIN).match(/const ROUTES\s*=\s*\{[\s\S]*?\n\};/)[0].matchAll(/^\s{2}(\w+):/gm)]
      .map((m) => m[1]);

    for (const match of HTML.matchAll(/data-navigate="([^"]+)"/g)) {
      assert.ok(routes.includes(match[1]), `data-navigate="${match[1]}" has no route`);
    }
    for (const file of JS) {
      for (const match of read(file).matchAll(/navigate\(\s*'([a-z]+)'/g)) {
        assert.ok(routes.includes(match[1]), `${rel(file)} navigates to '${match[1]}', which has no route`);
      }
    }
  });

  test('index.html carries markup only', () => {
    assert.doesNotMatch(HTML, /<style/, 'no inline styles');
    assert.doesNotMatch(HTML, /<script(?![^>]*\bsrc=)/, 'no inline scripts');
    assert.doesNotMatch(HTML, /\son\w+=/, 'no inline event handlers');
    assert.match(HTML, /<script type="module" src="src\/js\/main\.js">/, 'one module entry point');
  });

  test('every button declares type="button"', () => {
    assert.deepEqual([...HTML.matchAll(/<button(?![^>]*\btype=)[^>]*>/g)].map((m) => m[0]), []);
    for (const file of JS) {
      assert.deepEqual([...read(file).matchAll(/<button\s(?![^>]*\btype=)/g)].map((m) => m[0]), [],
        `${rel(file)} builds a button without an explicit type`);
    }
  });
});

describe('stylesheets', () => {
  const cssCode = CSS.map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const usedClasses = new Set();
  for (const match of HTML.matchAll(/\bclass="([^"]+)"/g)) {
    match[1].split(/\s+/).forEach((c) => c && usedClasses.add(c));
  }
  for (const file of JS) {
    const source = read(file);
    for (const match of source.matchAll(/class="([^"]+)"/g)) {
      match[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/).forEach((c) => c && usedClasses.add(c));
    }
    for (const match of source.matchAll(/'(is-[\w-]+)'/g)) usedClasses.add(match[1]);
  }
  const definedClasses = new Set([...cssCode.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((m) => m[1]));
  test('every class used is defined', () => {
    for (const name of usedClasses) {
      assert.ok(definedClasses.has(name), `class "${name}" is used but never defined in src/css`);
    }
  });
  test('every class defined is used — no dead CSS', () => {
    const unused = [...definedClasses].filter((name) => !usedClasses.has(name));
    assert.deepEqual(unused, []);
  });

  test('every custom property is declared or has a fallback', () => {
    const declared = new Set([...cssCode.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
    for (const file of JS) {
      for (const match of read(file).matchAll(/setProperty\(\s*'(--[\w-]+)'/g)) declared.add(match[1]);
    }
    for (const match of cssCode.matchAll(/var\((--[\w-]+)\s*(,?)/g)) {
      assert.ok(declared.has(match[1]) || match[2],
        `var(${match[1]}) is neither declared nor given a fallback`);
    }
  });

  test('only tokens.css contains raw colour values', () => {
    for (const file of CSS.filter((f) => !f.endsWith('tokens.css'))) {
      for (const { line, number } of read(file).split('\n')
        .map((line, i) => ({ line: line.replace(/\/\*[\s\S]*?\*\//g, ''), number: i + 1 }))) {
        assert.doesNotMatch(line, /#[0-9a-fA-F]{3,8}\b|\brgba?\(/,
          `${rel(file)}:${number} hard-codes a colour; add a token instead`);
      }
    }
  });

  test('all four stylesheets are linked, in cascade order', () => {
    const linked = [...HTML.matchAll(/href="(src\/css\/[^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(linked, [
      'src/css/tokens.css', 'src/css/base.css', 'src/css/components.css', 'src/css/screens.css'
    ]);
    for (const file of CSS) {
      assert.ok(linked.includes(rel(file)), `${rel(file)} exists but is never linked`);
    }
  });
});
