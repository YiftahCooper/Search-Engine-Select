// 1.3.6: Automatic colours, Title Case setting names, and stepping aside for Zen's
// floating address bar. These are declarative (preferences.json and style.css), so
// they are checked as files here and in a disposable Zen (see DEVELOPMENT.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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

test('dropdowns offer no meaningless "None" choice', () => {
  for (const name of ['size', 'theme']) assert.equal(pref(name).placeholder, false, name);
});

test('setting labels use Title Case', () => {
  for (const p of prefs) {
    const words = p.label.split(/[\s-]+/);
    words.forEach((w, i) => {
      if (i > 0 && small.has(w.toLowerCase())) assert.equal(w, w.toLowerCase(), `"${w}" in "${p.label}"`);
      else assert.match(w, /^[A-Z]/, `"${w}" in "${p.label}"`);
    });
  }
});

test('Automatic follows the colour scheme Zen gives the window, existing choices are untouched', () => {
  const auto = css.match(/@media -moz-pref\("extension\.search-engine-select\.theme", "auto"\) \{([^}]*)\}/);
  assert.ok(auto, 'auto block');
  for (const v of ['--ses-bg-color', '--ses-text-color', '--ses-border-color', '--ses-hover-bg'])
    assert.match(auto[1], new RegExp(`${v}: light-dark\\(#[0-9a-f]{6}, #[0-9a-f]{6}\\);`), v);
  // An unset or empty preference keeps the old Dark look.
  assert.match(css, /:root \{\r?\n  --ses-bg-color: #1c1b22;/);
});

test('the selector hides while Zen\'s floating address bar is open', () => {
  assert.match(css, /:root:has\(#urlbar\[zen-floating-urlbar="true"\]\) #search-engine-switcher-container \{\r?\n  visibility: hidden !important;/);
});

test('style.css keeps its CRLF line endings', () => {
  assert.equal(css.split('\n').length - 1, css.split('\r\n').length - 1);
});
