import test from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './harness.mjs';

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
