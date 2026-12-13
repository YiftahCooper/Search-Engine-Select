import test from 'node:test';
import assert from 'node:assert/strict';
import { harness, config, tick, defaultIds } from './harness.mjs';

test('Escape works while the trigger still has focus, and leaving the menu dismisses it', async t => {
  const h = await harness(); t.after(() => h.close());
  const button = h.document.querySelector('#ses-engine-select');
  const option = h.document.querySelector('.ses-engine-option');
  button.focus();
  button.click();
  const escape = new h.w.KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true});
  button.dispatchEvent(escape);
  assert.equal(escape.defaultPrevented, true);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.click();
  option.focus();
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  option.blur();
  assert.equal(button.getAttribute('aria-expanded'), 'false');
});

test('a long menu uses the larger side and fits after resizing at Large', async t => {
  const h = await harness(); t.after(() => h.close());
  const root = h.document.querySelector('#search-engine-switcher-container');
  const menu = h.document.querySelector('#ses-engine-options');
  Object.defineProperty(root, 'offsetHeight', {value: 50});
  root.getBoundingClientRect = () => ({top: 220, height: 60, bottom: 280});
  h.w.innerHeight = 540;
  h.document.querySelector('#ses-engine-select').click();
  assert.ok(menu.classList.contains('popup-below'));
  const height = () => Number(menu.style.maxHeight.match(/([0-9.]+)px/)[1]) * 1.2;
  assert.ok(height() <= 260 && height() > 230);
  h.w.innerHeight = 420;
  h.w.dispatchEvent(new h.w.Event('resize'));
  assert.ok(menu.classList.contains('popup-above'));
  assert.ok(height() <= 220 && height() > 190);
});

test('dragging the open selector dismisses the list before moving it', async t => {
  const h = await harness(); t.after(() => h.close());
  const button = h.document.querySelector('#ses-engine-select');
  const grip = h.document.querySelector('#ses-drag-handle');
  button.focus();
  button.click();
  const press = button => grip.dispatchEvent(new h.w.MouseEvent('mousedown', {button, clientY: 250, bubbles: true}));
  press(2);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  press(0);
  h.document.dispatchEvent(new h.w.MouseEvent('mousemove', {clientY: 400, bubbles: true}));
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(h.document.querySelector('#ses-engine-options').style.display, 'none');
  h.document.dispatchEvent(new h.w.MouseEvent('mouseup', {bubbles: true}));
});

test('stacked and grid splits keep the selector, list and drags in the selected pane', async t => {
  const key = 'extension.search-engine-select.y-coor';
  const h = await harness({prefs:{[key]:'620px'}}); t.after(() => h.close());
  const root = h.document.querySelector('#search-engine-switcher-container');
  const menu = h.document.querySelector('#ses-engine-options');
  const button = h.document.querySelector('#ses-engine-select');
  const grip = h.document.querySelector('#ses-drag-handle');
  const tab = () => h.w.gBrowser.tabContainer.dispatchEvent(new h.w.Event('TabSelect'));
  Object.defineProperties(root, {
    offsetTop: {get: () => parseFloat(root.style.top)},
    offsetHeight: {value: 48},
  });
  root.getBoundingClientRect = () => ({top:root.offsetTop-24, bottom:root.offsetTop+24, height:48});
  let pane = {x:300, width:900, top:40, bottom:390, height:350};
  h.w.gBrowser.selectedBrowser.getBoundingClientRect = () => pane;
  h.w.gZenViewSplitter = {currentView:0, _data:[{gridType:'hsep'}]};
  tab();
  assert.equal(root.style.top, '356px');
  assert.equal(h.prefs.get(key), '620px');
  button.click();
  assert.ok(menu.classList.contains('popup-above'));
  assert.equal(menu.style.maxHeight, 'min(50vh, 278px)');
  grip.dispatchEvent(new h.w.MouseEvent('mousedown',{button:0,clientY:356,bubbles:true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mousemove',{clientY:275,bubbles:true}));
  h.w.gZenViewSplitter._data[0].gridType = 'grid';
  pane = {x:300, width:440, top:430, bottom:760, height:330};
  tab();
  assert.equal(menu.style.display,'none');
  assert.equal(root.style.getPropertyValue('--ses-pane-width'),'440px');
  assert.equal(root.style.top,'620px');
  assert.equal(root.classList.contains('is-dragging'),false);
  h.document.dispatchEvent(new h.w.MouseEvent('mouseup',{bubbles:true}));
  assert.equal(h.prefs.get(key),'620px','a tab change cancels the previous drag');
  grip.dispatchEvent(new h.w.MouseEvent('mousedown',{button:0,clientY:620,bubbles:true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mousemove',{clientY:500,bubbles:true}));
  h.w.dispatchEvent(new h.w.Event('blur'));
  assert.equal(root.style.top,'620px','leaving the window restores the preferred height');
  assert.equal(root.classList.contains('is-dragging'),false);
  grip.dispatchEvent(new h.w.MouseEvent('mousedown',{button:0,clientY:620,bubbles:true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mousemove',{clientY:0,bubbles:true}));
  h.document.dispatchEvent(new h.w.MouseEvent('mouseup',{bubbles:true}));
  assert.equal(root.style.top,'464px');
  assert.equal(h.prefs.get(key),'464px');
  pane = {x:300, width:440, top:520, bottom:760, height:240};
  for (const observer of h.resize) observer.fn();
  assert.equal(root.style.top,'554px');
  h.w.gZenViewSplitter.currentView = -1;
  tab();
  assert.ok(!root.classList.contains('in-split-view'));
  assert.equal(root.style.top,'464px');
});

test('the initial menu ends at a complete row even with multi-line engine names', async t => {
  const h = await harness(); t.after(() => h.close());
  const root = h.document.querySelector('#search-engine-switcher-container');
  const menu = h.document.querySelector('#ses-engine-options');
  Object.defineProperty(root, 'offsetHeight', {value:48});
  root.getBoundingClientRect = () => ({top:188, bottom:236, height:48});
  h.w.innerHeight = 350;
  // 174px of space, including 2px of border and 8px of padding. The
  // fourth entry would show just the tops of its first line of text.
  Object.defineProperties(menu, {
    offsetHeight:{value:174}, clientHeight:{value:172}, scrollHeight:{value:349},
  });
  let y = 4;
  for (const [i, item] of Array.from(menu.children).entries()) {
    const height = i === 1 ? 93 : 31;
    Object.defineProperties(item, {offsetTop:{value:y}, offsetHeight:{value:height}});
    y += height;
  }
  h.document.querySelector('#ses-engine-select').click();
  assert.equal(menu.style.maxHeight, '165px');
});

test('hiding every destination hides the selector until a destination returns', async t => {
  const settings = {version:4, hidden:['native:Google','native:DuckDuckGo',...defaultIds], custom:[], order:[], overrides:[], removed:[]};
  const h = await harness({prefs:{[config]:JSON.stringify(settings)}}); t.after(() => h.close());
  const root = h.roots()[0], button = h.document.querySelector('#ses-engine-select');
  assert.equal(root.style.display, 'none');
  h.put(config, JSON.stringify({...settings, hidden:settings.hidden.slice(1)})); await tick();
  assert.deepEqual(h.options(), ['Google']);
  assert.equal(root.style.display, 'flex');
  button.click();
  h.put(config, JSON.stringify(settings)); await tick();
  assert.equal(root.style.display, 'none');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
});

test('expanding Glance leaves pane positioning even without a tab switch', async t => {
  const h = await harness(); t.after(() => h.close());
  const root = h.roots()[0], tab = h.w.gBrowser.selectedTab;
  h.w.gBrowser.selectedBrowser.getBoundingClientRect = () => ({x:290, width:530, top:100, bottom:470, height:370});
  tab.setAttribute('zen-glance-tab', 'true');
  h.w.dispatchEvent(new h.w.Event('GlanceOpen'));
  assert.equal(root.style.getPropertyValue('--ses-pane-x'), '290px');
  tab.removeAttribute('zen-glance-tab');
  for (const observer of h.resize) observer.fn();
  assert.equal(root.classList.contains('in-split-view'), false);
  assert.equal(root.style.getPropertyValue('--ses-pane-x'), '');
  assert.equal(root.style.top, '60%');
});

test('search starts during the fade and reopening cancels only the old dismissal', async t => {
  const h = await harness(); t.after(() => h.close());
  const button = h.document.querySelector('#ses-engine-select');
  const menu = h.document.querySelector('#ses-engine-options');
  const google = menu.children[1];
  const fade = { cancel() { this.cancelled = true; } };
  menu.animate = () => fade;
  button.click();
  google.focus();
  google.click();
  assert.equal(h.navigations[0][0], 'https://www.google.com/?q=hello');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(h.document.activeElement, button);
  assert.ok(menu.inert && google.classList.contains('is-picked'));
  h.document.body.click();
  assert.equal(menu.style.display, 'block');
  h.w.gBrowser.selectedBrowser.currentURI.spec = h.navigations[0][0];
  for (const listener of h.progress) listener.onLocationChange(h.w.gBrowser.selectedBrowser);
  assert.equal(button.textContent, 'DuckDuckGo');
  button.click();
  assert.ok(fade.cancelled);
  fade.onfinish();
  assert.equal(menu.style.display, 'block');
  assert.equal(menu.inert, false);
  assert.equal(menu.querySelector('.is-picked'), null);
  assert.equal(button.textContent, 'Google');
  assert.equal(button.getAttribute('aria-expanded'), 'true');
});

test('choosing the current engine finishes cleanly, and reduced motion skips the fade', async t => {
  const h = await harness(); t.after(() => h.close());
  const button = h.document.querySelector('#ses-engine-select');
  const menu = h.document.querySelector('#ses-engine-options');
  let animations = 0;
  const fade = { cancel() {} };
  menu.animate = () => { animations++; return fade; };
  button.click();
  menu.firstElementChild.click();
  assert.equal(h.navigations.length, 0);
  fade.onfinish();
  assert.equal(menu.style.display, 'none');
  assert.equal(menu.inert, false);
  h.w.matchMedia = () => ({ matches: true });
  button.click();
  menu.children[1].click();
  assert.equal(animations, 1);
  assert.equal(menu.style.display, 'none');
  assert.equal(h.navigations.length, 1);
});
