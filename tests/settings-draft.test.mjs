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

test('a right-to-left editor keeps both address fields left-to-right and the engine name local', async t => {
  const h = await harness({ settings: true, beforeEvaluate: w => { w.document.documentElement.dir = 'rtl'; } });
  t.after(() => h.close());
  row(h, 'custom-preset-youtube').querySelector('[data-ses-action=edit]').click();
  const field = name => h.document.querySelector(`[name="ses-${name}"]`);
  field('icon').value = 'url';
  field('icon').dispatchEvent(new h.w.Event('change'));
  const direction = name => field(name).closest('[dir]').dir;
  assert.equal(direction('url'), 'ltr');
  assert.equal(direction('icon-url'), 'ltr');
  assert.equal(direction('name'), 'rtl');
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

test('Cancel and switching to another editor dismiss the discarded draft’s error', async t => {
  const h = await harness({settings:true}); t.after(() => h.close());
  const edit = id => row(h, id).querySelector('[data-ses-action=edit]').click();
  const submit = h.document.querySelector('[data-ses-action=add]');
  const error = () => h.document.querySelector('[data-ses-error]').textContent;
  for (const next of [() => submit.nextElementSibling.click(), () => edit('custom-preset-reddit')]) {
    edit('custom-preset-youtube');
    h.document.querySelector('[name=ses-url]').value = 'https://video.example/';
    submit.click(); await settle();
    assert.match(error(), /searchTerms/);
    next();
    assert.equal(error(), '');
    assert.equal(h.prefs.has(config), false);
  }
});

test('editing a preset preserves its slot in the dialog and on a search page', async t => {
  const h = await harness({settings:true}); t.after(() => h.close());
  const labels = () => [...h.document.querySelectorAll('.ses-manager-label span')].map(e => e.textContent);
  const expected = labels().map(name => name === 'YouTube' ? 'Films' : name);
  row(h, 'custom-preset-youtube').querySelector('[data-ses-action=edit]').click();
  h.document.querySelector('[name=ses-name]').value = 'Films';
  h.document.querySelector('[data-ses-action=add]').click(); await settle();
  assert.deepEqual(labels(), expected);
  const page = await harness({prefs:{[config]:h.prefs.get(config)}}); t.after(() => page.close());
  assert.deepEqual(page.options(), expected);
});

test('checkbox and repeated Move keep focus on the same engine, including at the edge', async t => {
  const h = await harness({settings:true}); t.after(() => h.close());
  const target = () => row(h, 'custom-preset-google-images');
  const box = () => target().querySelector('input');
  const up = () => target().querySelector('[data-ses-action=up]');
  box().focus(); box().click(); await settle();
  assert.equal(h.document.activeElement, box());
  assert.equal(box().checked, false);
  up().focus(); up().click(); await settle();
  assert.equal(h.document.activeElement, up());
  h.document.activeElement.click(); await settle();
  assert.equal(up().disabled, true);
  assert.ok(target().contains(h.document.activeElement));
  assert.equal(h.document.activeElement.disabled, false);
});

test('Remove focuses an adjacent checkbox, then Removed Engines after the last row', async t => {
  const h = await harness({settings:true}); t.after(() => h.close());
  const list = h.document.querySelector('.ses-manager-list');
  while (list.childElementCount) {
    const before = list.childElementCount;
    const index = before === 2 ? 1 : 0;
    const remove = list.children[index].querySelector('[data-ses-action^="remove-"]');
    remove.focus(); remove.click(); await settle();
    assert.equal(list.childElementCount, before - 1);
    const neighbor = list.children[index] || list.lastElementChild;
    assert.equal(h.document.activeElement, neighbor?.querySelector('input') || h.document.querySelector('.ses-removed-engines summary'));
  }
});

test('Restore returns focus to the restored engine’s checkbox', async t => {
  const h = await harness({settings:true}); t.after(() => h.close());
  const youtube = () => row(h, 'custom-preset-youtube');
  youtube().querySelector('[data-ses-action="remove-custom"]').click(); await settle();
  h.document.querySelector('.ses-removed-engines').open = true;
  const restore = youtube().querySelector('[data-ses-action="restore-native"]');
  restore.focus(); restore.click(); await settle();
  assert.equal(h.document.activeElement, youtube().querySelector('input'));
});
