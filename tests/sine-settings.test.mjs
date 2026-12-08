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
  const ids=['enabled','size','theme','remember-position','open-in-new-tab'].map(n=>'extension-search-engine-select-'+n);
  for(const id of ids){const row=h.document.createElement('hbox');row.id=id;row.style.display='flex';content.append(row);}
  await tick();await tick();
  const shown=()=>ids.map(id=>h.document.getElementById(id).style.display);
  assert.deepEqual(shown(),['flex','none','none','none','none']);
  h.put(enabled,true);assert.deepEqual(shown(),['flex','flex','flex','flex','flex']);
  h.put(enabled,false);assert.deepEqual(shown(),['flex','none','none','none','none']);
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
  assert.equal(preview()[0].querySelectorAll('.ses-preview-selector').length,2);
  assert.equal(preview()[0].querySelectorAll('.ses-preview-selector.options-visible').length,1);
  h.put(enabled,true);await tick();await tick();assert.equal(preview()[0].hidden,false);
  assert.ok(preview()[0].querySelector('.ses-preview-engine span').textContent);
  h.evaluate();await tick();await tick();assert.equal(preview().length,1);
  h.unload();assert.equal(preview().length,0);assert.equal(h.observerCount(),0);
});

test('the selector preview loads no engine icon while the settings are closed or the selector is off',async t=>{
  const h=await harness({settings:true,prefs:{[enabled]:false}});t.after(()=>h.close());
  const content=h.document.querySelector('.sineItemPreferenceDialogContent');
  for(const id of ['enabled','size'].map(n=>'extension-search-engine-select-'+n)){const row=h.document.createElement('hbox');row.id=id;content.append(row);}
  await tick();await tick();
  const sources=()=>[...h.document.querySelectorAll('#ses-selector-preview img')].map(img=>img.getAttribute('src'));
  const dialog=h.document.querySelector('dialog');
  assert.deepEqual(sources(),[null,null]);
  h.put(enabled,true);await tick();await tick();assert.deepEqual(sources(),[null,null]);
  h.put(enabled,false);await tick();dialog.showModal();await tick();await tick();assert.deepEqual(sources(),[null,null]);
  h.put(enabled,true);await tick();await tick();
  const [first,second]=sources();assert.ok(first);assert.equal(second,null);
  // Closed before the icon finished: the unfinished icon is dropped.
  dialog.close();await tick();await tick();assert.deepEqual(sources(),[null,null]);
  // Shown again, the icon loads once, and the second copy takes what the first shows.
  dialog.showModal();await tick();await tick();
  const img=h.document.querySelector('#ses-selector-preview img');assert.ok(img.getAttribute('src'));
  img.dispatchEvent(new h.w.Event('load'));assert.equal(sources()[1],img.src);
  h.unload();assert.equal(h.observerCount(),0);
});
