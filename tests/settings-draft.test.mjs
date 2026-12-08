import test from 'node:test';
import assert from 'node:assert/strict';
import { harness, config, tick, engine } from './harness.mjs';

const settle = async () => { await tick(); await tick(); };
const row = (h, id) => h.document.querySelector(`[data-ses-engine="${id}"]`);

test('an engine draft can be saved after reordering in the same Configure window', async t => {
  const h = await harness({ settings: true }); t.after(() => h.close());
  row(h, 'native:Google').querySelector('[data-ses-action="edit"]').click();
  h.document.querySelector('[name="ses-name"]').value = 'My Google';
  row(h, 'native:Google').querySelector('[data-ses-action="up"]').click(); await settle();
  h.document.querySelector('[data-ses-action="add"]').click(); await settle();

  const saved = JSON.parse(h.prefs.get(config));
  assert.equal(saved.overrides[0]?.name, 'My Google');
  assert.equal(saved.order[0], 'native:Google');
  assert.equal(h.document.querySelector('[data-ses-error]').textContent, '');
});

test('an engine draft can be saved after deselecting another engine in the same window', async t => {
  const h = await harness({ settings: true }); t.after(() => h.close());
  row(h, 'custom-preset-youtube').querySelector('[data-ses-action="edit"]').click();
  h.document.querySelector('[name="ses-name"]').value = 'Videos';
  const checkbox = row(h, 'custom-preset-reddit').querySelector('input[type="checkbox"]');
  checkbox.checked = false; checkbox.dispatchEvent(new h.w.Event('change')); await settle();
  h.document.querySelector('[data-ses-action="add"]').click(); await settle();

  const saved = JSON.parse(h.prefs.get(config));
  assert.equal(saved.custom[0]?.name, 'Videos');
  assert.deepEqual(saved.hidden, ['custom-preset-reddit']);
  assert.equal(h.document.querySelector('[data-ses-error]').textContent, '');
});

test('saving before a list refresh finishes retains this window\'s own selection change', async t => {
  const engines = [engine('DuckDuckGo', 'https://duckduckgo.com'), engine('Google', 'https://www.google.com')];
  let delay = false, resolve;
  const pending = new Promise(done => { resolve = done; });
  const h = await harness({ settings: true, getEngines: () => delay ? pending : Promise.resolve(engines) });
  t.after(() => { resolve(engines); h.close(); });
  row(h, 'custom-preset-youtube').querySelector('[data-ses-action="edit"]').click();
  h.document.querySelector('[name="ses-name"]').value = 'Videos';
  delay = true;
  const checkbox = row(h, 'custom-preset-reddit').querySelector('input[type="checkbox"]');
  checkbox.checked = false; checkbox.dispatchEvent(new h.w.Event('change'));
  h.document.querySelector('[data-ses-action="add"]').click(); await settle();

  const saved = JSON.parse(h.prefs.get(config));
  assert.equal(saved.custom[0]?.name, 'Videos');
  assert.deepEqual(saved.hidden, ['custom-preset-reddit']);
});

test('a stale draft is still rejected after a refreshed window changes its own list', async t => {
  const h = await harness({ settings: true }); t.after(() => h.close());
  row(h, 'native:Google').querySelector('[data-ses-action="edit"]').click();
  h.document.querySelector('[name="ses-name"]').value = 'Stale Google';
  const incoming = JSON.stringify({ version: 4, removed: [], hidden: [], custom: [],
    order: [], overrides: [{ id: 'native:Google', name: 'New Google', url: 'https://www.google.com/?q={searchTerms}' }] });
  h.put(config, incoming);
  for (const observer of h.observers.get('browser-search-engine-modified')) observer.observe();
  await settle();
  const checkbox = row(h, 'custom-preset-reddit').querySelector('input[type="checkbox"]');
  checkbox.checked = false; checkbox.dispatchEvent(new h.w.Event('change')); await settle();
  const current = h.prefs.get(config);
  h.document.querySelector('[data-ses-action="add"]').click(); await settle();

  assert.equal(h.prefs.get(config), current);
  assert.equal(JSON.parse(current).overrides[0].name, 'New Google');
  assert.match(h.document.querySelector('[data-ses-error]').textContent, /another window/);
});

test('Automatic icon preview follows the search address as it is typed', async t => {
  const h = await harness({ settings: true }); t.after(() => h.close());
  h.document.querySelector('dialog').setAttribute('open', '');   // as Sine shows it
  const preview = () => h.document.querySelector('.ses-icon-preview');
  const url = h.document.querySelector('[name="ses-url"]');
  const type = async value => { url.value = value; url.dispatchEvent(new h.w.Event('input')); await new Promise(r => setTimeout(r, 650)); await settle(); };
  // Adding an engine: no address yet, then a full one: that site's own icon.
  await type('https://search.example/?q={searchTerms}');
  assert.equal(preview().getAttribute('src'), 'https://search.example/favicon.ico');
  // Editing Google: its own icon until the address changes; a half-typed address keeps it.
  row(h, 'native:Google').querySelector('[data-ses-action="edit"]').click(); await settle();
  const google = preview().getAttribute('src');
  await type('https://duck');
  assert.equal(preview().getAttribute('src'), google);
  await type('https://duckduckgo.com/?q={searchTerms}');
  assert.equal(preview().getAttribute('src'), 'https://duckduckgo.com/favicon.ico');
  // A chosen built-in icon is not replaced by typing.
  const choice = h.document.querySelector('[name="ses-icon"]'); choice.value = 'builtin:map'; choice.dispatchEvent(new h.w.Event('change'));
  const map = preview().getAttribute('src');
  await type('https://maps.example/?q={searchTerms}');
  assert.equal(preview().getAttribute('src'), map);
});

test('a pending Automatic icon redraw is dropped when the edit ends', async t => {
  const h = await harness({ settings: true }); t.after(() => h.close());
  const preview = () => h.document.querySelector('.ses-icon-preview');
  const url = h.document.querySelector('[name="ses-url"]');
  const wait = async () => { await new Promise(r => setTimeout(r, 650)); await settle(); };
  // Each way the draft ends: the dialog closes, Cancel edit, the window is reset.
  const ends = [
    () => h.document.querySelector('dialog').close(),
    () => { const c = [...h.document.querySelectorAll('button')].find(b => b.textContent === 'Cancel edit'); c.click(); },
    () => h.document.querySelector('.sineItemConfigureButton').click(),
  ];
  for (const end of ends) {
    h.document.querySelector('dialog').setAttribute('open', '');
    row(h, 'native:Google').querySelector('[data-ses-action="edit"]').click(); await settle();
    url.value = 'https://unsaved.example/?q={searchTerms}'; url.dispatchEvent(new h.w.Event('input'));
    end(); await settle();
    const after = preview().getAttribute('src');
    // If a timer survived it would draw what the box holds when it fires.
    url.value = 'https://late.example/?q={searchTerms}';
    await wait();
    assert.equal(preview().getAttribute('src'), after, end.toString());
    assert.ok(!/unsaved\.example|late\.example/.test(preview().getAttribute('src') || ''), end.toString());
    url.value = '';
  }
});

test('a pending Automatic icon redraw is dropped by Back up and reset invalid settings', async t => {
  const h = await harness({ settings: true, prefs: { [config]: '{broken' } }); t.after(() => h.close());
  h.document.querySelector('dialog').setAttribute('open', '');
  const preview = () => h.document.querySelector('.ses-icon-preview');
  const url = h.document.querySelector('[name="ses-url"]');
  url.value = 'https://unsaved.example/?q={searchTerms}'; url.dispatchEvent(new h.w.Event('input'));
  [...h.document.querySelectorAll('#ses-engine-manager button')].find(x => x.textContent === 'Back up and reset invalid settings').click();
  await settle();
  assert.equal(h.prefs.get(`${config}-backup`), '{broken');
  assert.equal(url.value, '', 'the reset ends the draft');
  const after = preview().getAttribute('src');
  url.value = 'https://late.example/?q={searchTerms}';   // what a surviving timer would draw
  await new Promise(r => setTimeout(r, 650)); await settle();
  assert.equal(preview().getAttribute('src'), after);
  assert.ok(!/unsaved\.example|late\.example/.test(preview().getAttribute('src') || ''));
});

test('a pending Automatic icon redraw does nothing once the dialog has closed, even before its close handler', async t => {
  const h = await harness({ settings: true }); t.after(() => h.close());
  const dialog = h.document.querySelector('dialog'); dialog.setAttribute('open', '');
  const preview = () => h.document.querySelector('.ses-icon-preview');
  const url = h.document.querySelector('[name="ses-url"]');
  row(h, 'native:Google').querySelector('[data-ses-action="edit"]').click(); await settle();
  const before = preview().getAttribute('src');
  url.value = 'https://unsaved.example/?q={searchTerms}'; url.dispatchEvent(new h.w.Event('input'));
  dialog.removeAttribute('open');                        // closed; its close event not yet handled
  await new Promise(r => setTimeout(r, 650)); await settle();
  assert.equal(preview().getAttribute('src'), before);
  // A later edit is a different edit: a redraw scheduled for the earlier one does nothing.
  dialog.setAttribute('open', '');
  url.value = 'https://unsaved.example/?q={searchTerms}'; url.dispatchEvent(new h.w.Event('input'));
  row(h, 'custom-preset-youtube').querySelector('[data-ses-action="edit"]').click(); await settle();
  const youtube = preview().getAttribute('src');
  await new Promise(r => setTimeout(r, 650)); await settle();
  assert.equal(preview().getAttribute('src'), youtube);
});
