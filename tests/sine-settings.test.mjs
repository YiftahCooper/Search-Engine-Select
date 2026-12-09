import {readFileSync} from 'node:fs';
import {defaultNames,defaultIds} from './harness.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {harness,config,enabled,tick} from './harness.mjs';

test('engine controls are available in Sine Configure without a search page, including when the selector is off',async t=>{
  const h=await harness({settings:true,prefs:{[enabled]:false}});t.after(()=>h.close());
  const root=h.document.querySelector('.sineItemPreferenceDialogContent #ses-engine-manager');assert(root);
  assert.equal(root.tagName,'SECTION');assert.equal(h.roots().length,0);assert.equal(h.progress.size,0);
  assert.equal(root.querySelectorAll('input[type=checkbox]').length,9);
  root.querySelector('[name=ses-name]').value='Example';root.querySelector('[name=ses-url]').value='https://example.org/?q={searchTerms}';root.querySelector('[data-ses-action=add]').click();await tick();
  assert.equal(JSON.parse(h.prefs.get(config)).custom[0].name,'Example');
  h.evaluate();await tick();assert.equal(h.document.querySelectorAll('#ses-engine-manager').length,1);
  h.unload();assert.equal(h.document.querySelectorAll('#ses-engine-manager').length,0);assert.equal(h.observerCount(),0);
});

test('engine management exists only in Sine Configure',async t=>{
  const h=await harness();t.after(()=>h.close());
  assert.equal(h.document.querySelector('#ses-engine-manager'),null);
  assert.equal(h.document.querySelector('[data-ses-action=manage]'),null);
});

test('Sine card rebuilding remounts controls and closing Configure clears unfinished entries',async t=>{
  const h=await harness({settings:true});t.after(()=>h.close());
  const card=h.document.querySelector('[mod-id]');card.innerHTML='<button class="sineItemConfigureButton">Configure</button><dialog><div class="sineItemPreferenceDialogContent"></div></dialog>';await tick();await tick();
  assert.equal(h.document.querySelectorAll('#ses-engine-manager').length,1);
  h.document.querySelector('[name=ses-name]').value='unfinished';h.document.querySelector('dialog').dispatchEvent(new h.w.Event('close'));await tick();
  assert.equal(h.document.querySelector('[name=ses-name]').value,'');
});

test('Configure edits refresh the active browser selector through shared preferences',async t=>{
  const browser=await harness();t.after(()=>browser.close());
  const settings=await harness({settings:true,services:browser.w.Services});t.after(()=>settings.close());
  const root=settings.document.querySelector('#ses-engine-manager');
  const google=[...root.querySelectorAll('label')].find(n=>n.textContent==='Google');google.querySelector('input').click();await tick();await tick();
  assert.deepEqual(browser.options(),['DuckDuckGo',...defaultNames]);
  root.querySelector('[name=ses-name]').value='Example';root.querySelector('[name=ses-url]').value='https://example.org/?q={searchTerms}';root.querySelector('[data-ses-action=add]').click();await tick();await tick();
  assert.deepEqual(browser.options(),['DuckDuckGo','Example',...defaultNames]);
  root.querySelector('[data-ses-action=remove-custom]').click();await tick();await tick();assert.deepEqual(browser.options(),['DuckDuckGo',...defaultNames]);
  assert.equal(browser.roots().length,1);
});

test('reopening Configure refreshes changes made while its dialog was closed',async t=>{
  const h=await harness({settings:true});t.after(()=>h.close());
  h.document.querySelector('dialog').dispatchEvent(new h.w.Event('close'));await tick();
  h.put(config,JSON.stringify({version:1,hidden:['native:Google'],custom:[]}));
  h.document.querySelector('.sineItemConfigureButton').click();await tick();await tick();
  assert.equal(h.document.querySelector('.ses-manager-list [data-ses-engine="native:Google"]'),null);
  assert.ok(h.document.querySelector('.ses-removed-engines [data-ses-engine="native:Google"] [data-ses-action="restore-native"]'));
});

test('rows that need the selector are hidden on opening while it is off, and follow it after',async t=>{
  const h=await harness({settings:true,prefs:{[enabled]:false}});t.after(()=>h.close());
  const content=h.document.querySelector('.sineItemPreferenceDialogContent');
  // Sine adds its rows after building the card, with every row showing.
  const ids=['enabled','size','theme','open-in-new-tab'].map(n=>'extension-search-engine-select-'+n);
  for(const id of ids){const row=h.document.createElement('hbox');row.id=id;row.style.display='flex';content.append(row);}
  await tick();await tick();
  const shown=()=>ids.map(id=>h.document.getElementById(id).style.display);
  assert.deepEqual(shown(),['flex','none','none','none']);
  h.put(enabled,true);assert.deepEqual(shown(),['flex','flex','flex','flex']);
  h.put(enabled,false);assert.deepEqual(shown(),['flex','none','none','none']);
  h.unload();assert.equal(h.observerCount(),0);
});

test('the selector preview sits above Selector Size, follows the selector being on, and goes on unload',async t=>{
  const h=await harness({settings:true,prefs:{[enabled]:false}});t.after(()=>h.close());
  const content=h.document.querySelector('.sineItemPreferenceDialogContent');
  const ids=['enabled','size','theme'].map(n=>'extension-search-engine-select-'+n);
  for(const id of ids){const row=h.document.createElement('hbox');row.id=id;row.style.display='flex';content.append(row);}
  await tick();await tick();
  const preview=()=>h.document.querySelectorAll('#ses-selector-preview');
  assert.equal(preview().length,1);
  assert.equal(preview()[0].nextElementSibling.id,'extension-search-engine-select-size');
  assert.equal(preview()[0].hidden,true);
  h.put(enabled,true);await tick();await tick();assert.equal(preview()[0].hidden,false);
  assert.ok(preview()[0].querySelector('.ses-preview-engine span').textContent);
  h.evaluate();await tick();await tick();assert.equal(preview().length,1);
  h.unload();assert.equal(preview().length,0);assert.equal(h.observerCount(),0);
});

test('for Automatic colours the preview draws the selector both in a light and in a dark colour scheme',async t=>{
  const h=await harness({settings:true});t.after(()=>h.close());
  const content=h.document.querySelector('.sineItemPreferenceDialogContent');
  const row=h.document.createElement('hbox');row.id='extension-search-engine-select-size';content.append(row);
  await tick();await tick();
  const groups=[...h.document.querySelectorAll('#ses-selector-preview .ses-preview-scheme')];
  assert.deepEqual(groups.map(g=>[g.dataset.scheme,g.querySelector('.ses-preview-scheme-label').textContent]),[['light','In light Zen'],['dark','In dark Zen']]);
  for(const g of groups){
    assert.equal(g.querySelectorAll('.ses-preview-selector').length,2);
    assert.equal(g.querySelectorAll('.ses-preview-selector.options-visible').length,1);
  }
  // style.css: each row has its colour scheme; the dark row and the labels show
  // only under the same condition as the Automatic palette, so other colours get one row.
  const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
  const block=css.slice(css.indexOf('#ses-selector-preview {'));
  assert.match(block,/\.ses-preview-scheme\[data-scheme="light"\] \{ color-scheme: light; \}/);
  assert.match(block,/\.ses-preview-scheme\[data-scheme="dark"\] \{ color-scheme: dark; display: none; \}/);
  assert.match(block,/\.ses-preview-scheme-label \{[^}]*display: none; \}/);
  const auto='@media (-moz-pref("extension.search-engine-select.theme", "auto")) and (-moz-pref("extension.search-engine-select.theme-checked"))';
  assert.ok(css.indexOf(auto)<css.indexOf('#ses-selector-preview {'),'the palette uses the same condition');
  const shown=block.slice(block.indexOf(auto));
  assert.match(shown,/^[^}]*\.ses-preview-scheme\[data-scheme="dark"\] \{ display: flex; \}\s*\.ses-preview-scheme-label \{ display: block; \}/);
  // Nothing follows Zen's or the system's appearance any more.
  const source=readFileSync(new URL('../src/selector-preview.js',import.meta.url),'utf8');
  for(const gone of ['matchMedia','colorScheme','addObserver','zen.view.window.scheme','addEventListener']) assert.ok(!source.includes(gone),gone);
  h.unload();assert.equal(h.observerCount(),0);
});

test('the preview engine button undoes the settings page\'s centred content and rounded corners (icon cut off at rest in 1.3.8)',()=>{
  // Sine's settings give every button justify-content: center, and Zen's give it
  // rounded corners (!important). At rest the button is 34px wide around 40px of
  // icon and gap, so centring moved the icon 3px out of view; the real selector's
  // button starts its icon at its edge and has square corners.
  const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
  const block=css.slice(css.indexOf('#ses-selector-preview {'));
  const rule=block.slice(block.indexOf('.ses-preview-engine {'));
  const body=rule.slice(0,rule.indexOf('}'));
  assert.match(body,/justify-content: normal;/);
  assert.match(body,/border-radius: 0 !important;/);
  // The real selector's button sets neither, so the preview keeps its defaults.
  const shared=css.slice(css.indexOf('#ses-engine-select, .ses-preview-engine {'));
  assert.ok(!/justify-content|border-radius/.test(shared.slice(0,shared.indexOf('img {'))));
});

test('the selector preview loads no engine icon while the settings are closed or the selector is off',async t=>{
  const h=await harness({settings:true,prefs:{[enabled]:false}});t.after(()=>h.close());
  const content=h.document.querySelector('.sineItemPreferenceDialogContent');
  for(const id of ['enabled','size'].map(n=>'extension-search-engine-select-'+n)){const row=h.document.createElement('hbox');row.id=id;content.append(row);}
  await tick();await tick();
  const imgs=()=>[...h.document.querySelectorAll('#ses-selector-preview img')];
  const sources=()=>imgs().map(img=>img.getAttribute('src'));
  const none=[null,null,null,null];
  const dialog=h.document.querySelector('dialog');
  assert.deepEqual(sources(),none);
  h.put(enabled,true);await tick();await tick();assert.deepEqual(sources(),none);
  h.put(enabled,false);await tick();dialog.showModal();await tick();await tick();assert.deepEqual(sources(),none);
  h.put(enabled,true);await tick();await tick();
  const [first,...rest]=sources();assert.ok(first);assert.deepEqual(rest,[null,null,null]);
  // Closed before the icon finished: the started image loses its source and
  // handlers, and a late load does nothing.
  const started=imgs()[0];
  dialog.close();await tick();await tick();
  assert.deepEqual(sources(),none);
  assert.equal(started.getAttribute('src'),null);assert.equal(started.onload,null);assert.equal(started.onerror,null);
  started.dispatchEvent(new h.w.Event('load'));assert.deepEqual(sources(),none);
  // Turned off before it finished: the same.
  dialog.showModal();await tick();await tick();
  const again=imgs()[0];assert.ok(again.getAttribute('src'));
  h.put(enabled,false);await tick();await tick();
  assert.equal(again.getAttribute('src'),null);assert.equal(again.onload,null);assert.deepEqual(sources(),none);
  // Shown again, the icon loads once, and the copies take what the first shows.
  h.put(enabled,true);await tick();await tick();
  const img=imgs()[0];assert.ok(img.getAttribute('src'));
  img.dispatchEvent(new h.w.Event('load'));
  assert.deepEqual(sources().slice(1),[img.src,img.src,img.src]);
  assert.deepEqual(imgs().slice(1).map(i=>i.getAttribute('referrerpolicy')),['no-referrer','no-referrer','no-referrer']);
  // Unloaded while loading: the source and handlers go, and a late load copies nothing.
  h.put(enabled,false);await tick();h.put(enabled,true);await tick();await tick();
  const late=imgs()[0], copies=imgs().slice(1);assert.ok(late.getAttribute('src'));
  h.unload();
  assert.equal(late.getAttribute('src'),null);assert.equal(late.onload,null);assert.equal(late.onerror,null);
  late.dispatchEvent(new h.w.Event('load'));assert.deepEqual(copies.map(c=>c.getAttribute('src')),[null,null,null]);
  assert.equal(h.observerCount(),0);
});
