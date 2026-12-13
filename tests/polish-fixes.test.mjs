// 1.3.5 fixes found while checking on Zen 1.25.1b. Each case fails on the 1.3.4 runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import { harness, tick } from './harness.mjs';

const yCoor = 'extension.search-engine-select.y-coor';
const settle = async () => { await tick(); await tick(); };
const container = h => h.document.querySelector('#search-engine-switcher-container');

// Firefox 126+ engines have getIconURL() and no iconURI.
function modernEngine(name, origin, icon) {
  return { id: name, name, getIconURL: async () => icon,
    getSubmission: term => ({ uri: { spec: `${origin}/?q=${encodeURIComponent(term)}` }, postData: null }) };
}

test('unedited browser engines show their bundled icon from getIconURL, not a favicon request', async t => {
  const engines = [modernEngine('DuckDuckGo', 'https://duckduckgo.com', 'blob:system/ddg'),
    modernEngine('Google', 'https://www.google.com', '')];
  const h = await harness({getEngines: async () => engines}); t.after(() => h.close());
  await settle();
  const icon = name => [...h.document.querySelectorAll('.ses-engine-option')]
    .find(x => x.textContent.trim() === name).querySelector('img').getAttribute('src');
  assert.equal(icon('DuckDuckGo'), 'blob:system/ddg');
  // No bundled icon: the old fallback order still applies.
  assert.equal(icon('Google'), 'https://www.google.com/favicon.ico');
  assert.equal(h.document.querySelector('#ses-engine-select img').getAttribute('src'), 'blob:system/ddg');
});

test('dragging to the top keeps the whole selector inside the window despite its centring transform', async t => {
  const h = await harness({prefs: {[yCoor]: '200px'}, beforeEvaluate(w) {
    // Like Gecko: style.top is the element's centre (translateY(-50%)), 48px tall.
    Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', {configurable: true, get() { return this.id === 'search-engine-switcher-container' ? 48 : 0; }});
    Object.defineProperty(w.HTMLElement.prototype, 'offsetTop', {configurable: true, get() { return this.id === 'search-engine-switcher-container' ? parseFloat(this.style.top) || 0 : 0; }});
    const original = w.HTMLElement.prototype.getBoundingClientRect;
    w.HTMLElement.prototype.getBoundingClientRect = function() {
      if (this.id !== 'search-engine-switcher-container') return original.call(this);
      const top = (parseFloat(this.style.top) || 0) - 24;
      return {top, bottom: top + 48, height: 48, left: 0, right: 40, width: 40, x: 0, y: top};
    };
  }}); t.after(() => h.close());
  const root = container(h), handle = h.document.querySelector('#ses-drag-handle');
  handle.dispatchEvent(new h.w.MouseEvent('mousedown', {button: 0, clientY: 200, bubbles: true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mousemove', {clientY: -500, bubbles: true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mouseup', {clientY: -500, bubbles: true}));
  assert.equal(root.style.top, '34px', 'visible top edge stays 10px below the window top');
  handle.dispatchEvent(new h.w.MouseEvent('mousedown', {button: 0, clientY: 0, bubbles: true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mousemove', {clientY: 5000, bubbles: true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mouseup', {clientY: 5000, bubbles: true}));
  assert.equal(root.style.top, `${768 - 48 - 10 + 24}px`, 'and can reach 10px above the bottom edge');
});

test('the selector follows a Glance to where it settles (GlanceOpen), not where it was mid-animation', async t => {
  const h = await harness(); t.after(() => h.close());
  let x = 186;
  h.w.gBrowser.selectedBrowser.getBoundingClientRect = () => ({x, width: 868});
  h.w.gBrowser.selectedTab.setAttribute('zen-glance-tab', 'true');
  h.w.gBrowser.tabContainer.dispatchEvent(new h.w.Event('TabSelect'));
  assert.equal(container(h).style.getPropertyValue('--ses-pane-x'), '186px');
  x = 294.5; // the animation finished
  h.w.dispatchEvent(new h.w.Event('GlanceOpen'));
  assert.equal(container(h).style.getPropertyValue('--ses-pane-x'), '294.5px');
});

// A Zen icon lookup that resolves late, controlled by the test.
function delayedEngine(name, origin) {
  let resolve; const pending = new Promise(r => { resolve = r; });
  return { engine: { id: name, name, getIconURL: () => pending,
    getSubmission: term => ({ uri: { spec: `${origin}/?q=${encodeURIComponent(term)}` }, postData: null }) }, resolve };
}

test('a late Zen icon lookup does not replace the icon chosen in Configure', async t => {
  const google = delayedEngine('Google', 'https://www.google.com');
  const h = await harness({settings: true, getEngines: async () => [google.engine]}); t.after(() => h.close());
  await settle();
  h.document.querySelector('[data-ses-engine="native:Google"] [data-ses-action="edit"]').click();
  const choice = h.document.querySelector('[name="ses-icon"]');
  const builtin = [...choice.options].find(o => o.value.startsWith('builtin:')).value;
  choice.value = builtin; choice.dispatchEvent(new h.w.Event('change'));
  const preview = h.document.querySelector('.ses-icon-preview'), chosen = preview.getAttribute('src');
  google.resolve('blob:system/google'); await settle();
  assert.equal(preview.getAttribute('src'), chosen);
  assert.equal(preview.onerror, null, 'no fallback of the old lookup is left on the preview');
});

test('an icon lookup that resolves after unload or a list refresh loads nothing', async t => {
  const google = delayedEngine('Google', 'https://www.google.com');
  const h = await harness({getEngines: async () => [google.engine]}); t.after(() => h.close());
  await settle();
  // Google's images wait for the lookup; preset engines have their icons already.
  const images = [...h.document.querySelectorAll('#search-engine-switcher-container img')].filter(img => !img.hasAttribute('src'));
  assert.ok(images.length > 0);
  h.unload();
  google.resolve(''); await settle();
  for (const img of images) assert.equal(img.getAttribute('src'), null);
});

test('a fallback after a failed icon stops once the image is discarded', async t => {
  const h = await harness({getEngines: async () => [modernEngine('Google', 'https://www.google.com', '')]}); t.after(() => h.close());
  await settle();
  const img = [...h.document.querySelectorAll('.ses-engine-option')].find(x => x.textContent.trim() === 'Google').querySelector('img');
  assert.equal(img.getAttribute('src'), 'https://www.google.com/favicon.ico');
  h.unload();
  img.onerror?.();
  assert.equal(img.getAttribute('src'), 'https://www.google.com/favicon.ico', 'the Google favicon service is not asked');
});

test('Configure shows icons without Edit, including after reorder and in Removed Engines', async t => {
  const h = await harness({settings: true}); t.after(() => h.close());
  const q = selector => h.document.querySelector(selector);
  const images = () => [...h.document.querySelectorAll('.ses-manager-list .ses-manager-row img')];
  await settle();
  assert.equal(images().length, 9);
  assert.ok(images().every(img => !img.hasAttribute('src')));
  q('dialog').showModal(); await settle();
  assert.ok(images().every(img => img.src && img.alt === ''));
  const original = images().map(img => img.src);
  q('[data-ses-action="down"]').click(); await settle();
  assert.deepEqual(images().map(img => img.src), [original[1], original[0], ...original.slice(2)]);
  q('[data-ses-action="remove-native"]').click(); await settle();
  const details = q('.ses-removed-engines');
  assert.ok(!details.querySelector('img').hasAttribute('src'));
  details.open = true;
  details.dispatchEvent(new h.w.Event('toggle'));
  assert.equal(details.querySelector('img').src, original[1]);
  q('dialog').close(); await settle();
  assert.ok(images().every(img => !img.hasAttribute('src')));
});

test('a gear click asks once, and a collapsed list waits to resume native icon lookup', async t => {
  const google = delayedEngine('Google', 'https://www.google.com');
  let requests = 0;
  const resolveIcon = google.engine.getIconURL;
  google.engine.getIconURL = () => { requests++; return resolveIcon(); };
  const h = await harness({settings: true, getEngines: async () => [google.engine]}); t.after(() => h.close());
  const q = selector => h.document.querySelector(selector);
  await settle();
  const gear = q('.sineItemConfigureButton');
  gear.addEventListener('click', () => q('dialog').showModal(), true);
  gear.click(); await settle();
  assert.equal(requests, 1);
  q('[data-ses-action="remove-native"]').click(); await settle();
  const details = q('.ses-removed-engines');
  details.open = true; details.dispatchEvent(new h.w.Event('toggle')); await settle();
  assert.equal(requests, 2);
  details.open = false; google.resolve(''); await settle();
  assert.equal(details.querySelector('img').getAttribute('src'), null);
  details.open = true; details.dispatchEvent(new h.w.Event('toggle')); await settle();
  assert.equal(details.querySelector('img').src, 'https://www.google.com/favicon.ico');
});
