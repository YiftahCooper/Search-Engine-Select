// 1.3.6: Automatic colours, Title Case setting names, and stepping aside for Zen's
// floating address bar. These are declarative (preferences.json and style.css), so
// they are checked as files here and in a disposable Zen (see DEVELOPMENT.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { harness } from './harness.mjs';

const prefs = JSON.parse(await readFile(new URL('../preferences.json', import.meta.url), 'utf8'));
const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
const pref = name => prefs.find(p => p.property === `extension.search-engine-select.${name}`);
const small = new Set(['a', 'an', 'the', 'and', 'or', 'to', 'in', 'on', 'of', 'for', 'at', 'by']);

test('colours: Automatic is offered first and is the default for new installs', () => {
  const theme = pref('theme');
  assert.equal(theme.defaultValue, 'auto');
  assert.deepEqual(theme.options.map(o => o.value), ['auto', 'dark', 'light', 'amoled']);
  assert.equal(theme.options[0].label, 'Automatic');
});

test('1.3.7: no debug switch in the window, and Sine-only description fields are not used', () => {
  assert.equal(pref('debug-mode'), undefined);
  for (const p of prefs) assert.equal(p.description, undefined, `${p.property}: Sine never shows "description"; put it after a line break in the label`);
  for (const name of ['size', 'theme', 'remember-position', 'open-in-new-tab'])
    assert.deepEqual(pref(name).conditions, [{ if: { property: 'extension.search-engine-select.enabled', value: true } }], name);
});

test('dropdowns offer no meaningless "None" choice', () => {
  for (const name of ['size', 'theme']) assert.equal(pref(name).placeholder, false, name);
});

test('setting labels use Title Case', () => {
  for (const p of prefs) {
    // A label's first line is its name; Sine shows the rest as its description (sentence case).
    const words = p.label.split('\n')[0].split(/[\s-]+/).map(w => w.replace(/^\(/, ''));
    words.forEach((w, i) => {
      if (i > 0 && small.has(w.toLowerCase())) assert.equal(w, w.toLowerCase(), `"${w}" in "${p.label}"`);
      else assert.match(w, /^[A-Z]/, `"${w}" in "${p.label}"`);
    });
  }
});

test('Automatic follows the colour scheme Zen gives the window, existing choices are untouched', () => {
  const auto = css.match(/@media \(-moz-pref\("extension\.search-engine-select\.theme", "auto"\)\) and \(-moz-pref\("extension\.search-engine-select\.theme-checked"\)\) \{([^}]*)\}/);
  assert.ok(auto, 'auto block');
  for (const v of ['--ses-bg-color', '--ses-text-color', '--ses-border-color', '--ses-hover-bg'])
    assert.match(auto[1], new RegExp(`${v}: light-dark\\(#[0-9a-f]{6}, #[0-9a-f]{6}\\);`), v);
  // An unset or empty preference keeps the old Dark look.
  assert.match(css, /:root \{\r?\n  --ses-bg-color: #1c1b22;/);
});

test('the selector hides while Zen\'s floating address bar is open', () => {
  assert.match(css, /:root:has\(#urlbar\[zen-floating-urlbar="true"\]:popover-open\) #search-engine-switcher-container \{\r?\n  visibility: hidden !important;/);
});

test('style.css keeps its CRLF line endings', () => {
  assert.equal(css.split('\n').length - 1, css.split('\r\n').length - 1);
});

// Colour and size settled at startup (1.3.6 review): an earlier install is never moved
// to Automatic, and legacy "None" values become what the selector really showed.
const P = 'extension.search-engine-select.';
async function startWith(prefs) {
  const h = await harness({ prefs });
  const result = Object.fromEntries([...h.prefs].filter(([k]) => k.startsWith(P)).map(([k, v]) => [k.slice(P.length), v]));
  h.close();
  return result;
}

test('a new install gets Automatic', async () => {
  const p = await startWith({});
  assert.equal(p.theme, 'auto');
  assert.equal(p['theme-checked'], true);
});

test('an earlier install with no stored colour stays Dark', async () => {
  const p = await startWith({ [P + 'y-coor']: '60%' });
  assert.equal(p.theme, 'dark');
  assert.equal(p['theme-checked'], true);
});

test('an earlier install where Sine already wrote the new default goes back to Dark', async () => {
  assert.equal((await startWith({ [P + 'y-coor']: '60%', [P + 'theme']: 'auto' })).theme, 'dark');
});

test('stored colours are kept, on earlier and new installs', async () => {
  for (const theme of ['dark', 'light', 'amoled']) {
    assert.equal((await startWith({ [P + 'y-coor']: '312px', [P + 'theme']: theme })).theme, theme);
    assert.equal((await startWith({ [P + 'theme']: theme })).theme, theme);
  }
});

test('a new install that Sine set up first keeps Automatic', async () => {
  assert.equal((await startWith({ [P + 'theme']: 'auto' })).theme, 'auto');
});

test('after the first check, a later Automatic choice is kept', async () => {
  assert.equal((await startWith({ [P + 'y-coor']: '60%', [P + 'theme']: 'auto', [P + 'theme-checked']: true })).theme, 'auto');
});

test('legacy "None" choices become Normal and Dark', async () => {
  for (const extra of [{}, { [P + 'y-coor']: '60%' }, { [P + 'theme-checked']: true }]) {
    const p = await startWith({ ...extra, [P + 'size']: '', [P + 'theme']: '' });
    assert.equal(p.size, 'normal');
    assert.equal(p.theme, 'dark');
  }
});
