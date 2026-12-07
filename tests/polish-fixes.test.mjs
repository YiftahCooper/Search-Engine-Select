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
