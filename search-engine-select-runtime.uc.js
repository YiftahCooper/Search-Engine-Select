// Generated from src/switcher.js. Run node build.mjs to rebuild.
// ==UserScript==
// @name            Search Engine Select
// @description     Adds a floating UI to switch search engines on a search results page.
// @author          Bibek Bhusal
// @version         1.3.15
// @lastUpdated     2026-12-13
// @ignorecache
// @homepage        https://github.com/YiftahCooper/Search-Engine-Select
// ==/UserScript==

// Local source based on Vertex-Mods/Search-Engine-Select v1.1.32.
// Build the installable script with node build.mjs.

(() => {
  // Re-evaluation must release the old owner before registering new callbacks.
  const ownerKey = '__searchEngineSelect';
  window[ownerKey]?.unload();

  // utils/favicon.js
  const genericSearchIcon = 'chrome://global/skin/icons/search-glass.svg';
  function searchEngineIcons(engine) {
    if (engine?.sesIcon?.kind === 'builtin') return [builtinIcon(engine.sesIcon.name),genericSearchIcon];
    if (engine?.sesIcon?.kind === 'url') return [engine.sesIcon.data,genericSearchIcon];
    if (engine?.sesDefaultIcon) return [engine.sesDefaultIcon,genericSearchIcon];
    const candidates = [];
    if (engine?.iconURI?.spec === genericSearchIcon) return [genericSearchIcon];
    if (engine?.iconURI?.spec) candidates.push(engine.iconURI.spec);
    try {
      const url = new URL(engine?.sesIconOrigin || engine?.getSubmission('')?.uri?.spec);
      if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) {
        candidates.push(`${url.origin}/favicon.ico`);
        // Retain the native fallback only for public-looking DNS names. Never
        // disclose configured engines, IP literals or local names to Google.
        const host = url.hostname.toLowerCase().replace(/\.$/, '');
        const publicName = /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) &&
          !/(^|\.)(localhost|local|internal|intranet|lan|home|home\.arpa|test|invalid|example|onion)$/.test(host);
        if (!engine.sesId && publicName)
          candidates.push(`https://s2.googleusercontent.com/s2/favicons?domain_url=https://${host}&sz=32`);
      }
    } catch {}
    return [...new Set([...candidates, genericSearchIcon])];
  }
  function setSearchEngineIcon(img, engine, canLoad = null) {
    let candidates = searchEngineIcons(engine);
    let index = 0;
    img.alt = '';
    img.setAttribute('referrerpolicy', 'no-referrer');
    const advance = () => {
      if (canLoad && !canLoad()) { img.onerror = null; return; }
      // Install the handler before src, and remove it at the terminal fallback.
      // Each candidate is attempted at most once per rendered image.
      img.onerror = index < candidates.length - 1 ? next : null;
      img.src = candidates[index++];
    };
    // Later fallbacks run only while the image is still shown, so an image
    // discarded by a list refresh, settings change or unload sends no request.
    const next = () => { if (img.isConnected) advance(); else img.onerror = null; };
    // Firefox 126+ engines expose their bundled icon only through getIconURL().
    // Ask for it first, so unedited browser engines show their own local icon
    // without a favicon request; fall back to the list above if it has none.
    if (!engine?.sesId && !engine?.iconURI && typeof engine?.getIconURL === 'function') {
      const token = img.sesIconToken = {};
      const start = url => {
        // Callers attach the image in the same task, so a detached image here
        // was discarded (list refresh, unload) and must not load anything.
        if (img.sesIconToken !== token || !img.isConnected) return;
        if (url) candidates = [url, ...candidates];
        advance();
      };
      let pending;
      try { pending = Promise.resolve(engine.getIconURL(32)); } catch { pending = Promise.resolve(); }
      pending.then(url => start(typeof url === 'string' ? url : ''), () => start(''));
      return;
    }
    img.sesIconToken = null;
    advance();
  }

  // utils/startup-finish.js
  function startupFinish(callback) {
    if (document.readyState === "complete")
      callback();
    else
      window.addEventListener("load", callback, { once: !0 });
  }

  // utils/parse.js
  var parseElement = (elementString) => {
    let element = new DOMParser().parseFromString(elementString, "text/html");
    if (element.body.children.length)
      element = element.body.firstChild;
    else
      element = element.head.firstChild;
    return element;
  }, escapeXmlAttribute = (str) => {
    if (typeof str !== "string")
      return str;
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  };

  // utils/pref.js
  function setPref(key, value) {
    try {
      let prefService = Services.prefs;
      if (typeof value === "boolean")
        prefService.setBoolPref(key, value);
      else if (typeof value === "number")
        prefService.setIntPref(key, value);
      else
        prefService.setStringPref(key, value);
    } catch {}
  }
  var getPref = (key, defaultValue) => {
    try {
      let prefService = Services.prefs, type = prefService.getPrefType(key);
      if (type === prefService.PREF_STRING)
        return prefService.getStringPref(key);
      else if (type === prefService.PREF_INT)
        return prefService.getIntPref(key);
      else if (type === prefService.PREF_BOOL)
        return prefService.getBoolPref(key);
      return defaultValue;
    } catch {
      return defaultValue;
    }
  }, setPrefIfUnset = (key, value) => {
    if (Services.prefs.getPrefType(key) === 0)
      setPref(key, value);
  };
  function addPrefListener(name, callback) {
    let modified_callback = () => {
      callback({ value: getPref(name) });
    };
    Services.prefs.addObserver(name, modified_callback);
    return () => Services.prefs.removeObserver(name, modified_callback);
  }
  class PREFS {
    static MOD_NAME = "BasePrefs";
    static DEBUG_MODE = "";
    static defaultValues = {};
    static getPref(key, defaultValue = void 0) {
      let defaultVal = defaultValue !== void 0 ? defaultValue : this.defaultValues[key];
      return getPref(key, defaultVal);
    }
    static setPref(prefKey, value) {
      setPref(prefKey, value);
    }
    static setInitialPrefs() {
      for (let [key, value] of Object.entries(this.defaultValues))
        setPrefIfUnset(key, value);
    }
    static get debugMode() {
      if (!this.DEBUG_MODE)
        return !1;
      return this.getPref(this.DEBUG_MODE);
    }
    static debugLog(...args) {
      if (this.debugMode)
        console.log(`${this.MOD_NAME}:`, ...args);
    }
    static debugError(...args) {
      if (this.debugMode)
        console.error(`${this.MOD_NAME}:`, ...args);
    }
  }

  // search-engine-select/utils/prefs.js
  class SearchEngineSelectPREFS extends PREFS {
    static MOD_NAME = "SearchEngineSelect";
    static DEBUG_MODE = "extension.search-engine-select.debug-mode";
    static ENABLED = "extension.search-engine-select.enabled";
    static Y_COOR = "extension.search-engine-select.y-coor";
    static defaultValues = {
      [SearchEngineSelectPREFS.DEBUG_MODE]: !1,
      [SearchEngineSelectPREFS.ENABLED]: !0,
      [SearchEngineSelectPREFS.Y_COOR]: "60%"
    };
    static get enabled() {
      return this.getPref(this.ENABLED);
    }
    static get yCoor() {
      return this.getPref(this.Y_COOR);
    }
    static set yCoor(value) {
      this.setPref(this.Y_COOR, value);
    }
  }
  var PREFS2 = SearchEngineSelectPREFS;
  // Saved positions are "<n>px" (drag) or "<n>%" (default). Anything else,
  // including hand-edited values, falls back to the default.
  function sanitizeTop(value) {
    const match = /^\s*(\d+(?:\.\d+)?)\s*(px|%)?\s*$/.exec(String(value ?? ''));
    if (!match || !Number.isFinite(Number(match[1]))) return SearchEngineSelectPREFS.defaultValues[SearchEngineSelectPREFS.Y_COOR];
    return match[2] === '%' ? `${Math.min(Number(match[1]), 100)}%` : `${Number(match[1])}px`;
  }

  // Default engines appear in the same editable list as browser/custom engines.
// Stable legacy IDs retain existing 1.3.0 edits, icons and order.
const SES_PRESETS = [
  {id:'google-images',name:'Google Images',url:'https://www.google.com/search?udm=2&q={searchTerms}'},
  {id:'youtube',name:'YouTube',url:'https://www.youtube.com/results?search_query={searchTerms}'},
  {id:'google-maps',name:'Google Maps',url:'https://www.google.com/maps/search/?api=1&query={searchTerms}'},
  {id:'google-scholar',name:'Google Scholar',url:'https://scholar.google.com/scholar?q={searchTerms}'},
  {id:'reddit',name:'Reddit',url:'https://www.reddit.com/search/?q={searchTerms}'},
  {id:'reddit-google',name:'Reddit via Google',url:'https://www.google.com/search?q=site%3Areddit.com%20{searchTerms}'},
  {id:'pdf-google',name:'PDFs via Google',url:'https://www.google.com/search?q={searchTerms}%20filetype%3Apdf'}
];
function presetForEngine(id) { return SES_PRESETS.find(preset => `custom-preset-${preset.id}` === id); }

  const SES_ICON_NAMES = {picture:'Picture',pdf:'PDF Document',discussion:'Discussion',map:'Map',book:'Book',search:'Search'};
// Self-contained service marks: no favicon request can turn a default into a
// generic placeholder. Filtered Google searches carry an explicit visual badge.
function defaultEngineIcon(id) {
  const google='<path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h6.2a5.3 5.3 0 0 1-2.3 3.5v2.8h3.7C21.8 18.6 23 15.7 23 12.3z"/><path fill="#34A853" d="M12 23c3.1 0 5.7-1 7.6-2.8l-3.7-2.8c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v2.9A11.5 11.5 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.6 13.8a7 7 0 0 1 0-4.4V6.5H1.8a11.5 11.5 0 0 0 0 10.2z"/><path fill="#EA4335" d="M12 4.7c1.7 0 3.2.6 4.4 1.8l3.3-3.3A11 11 0 0 0 12 0 11.5 11.5 0 0 0 1.8 6.5l3.8 2.9C6.5 6.7 9 4.7 12 4.7z"/>';
  const reddit='<circle cx="16" cy="16" r="15" fill="#ff4500"/><g fill="white"><ellipse cx="16" cy="19" rx="10" ry="7"/><circle cx="6" cy="16" r="3"/><circle cx="26" cy="16" r="3"/><circle cx="23" cy="8" r="2.4"/></g><path d="m16 13 2-7 5 2" fill="none" stroke="white" stroke-width="2"/><g fill="#ff4500"><circle cx="12" cy="18" r="1.7"/><circle cx="20" cy="18" r="1.7"/></g><path d="M12 22q4 3 8 0" fill="none" stroke="#ff4500" stroke-width="1.5" stroke-linecap="round"/>';
  const drawings={
    'google-images':`<g transform="translate(1 1) scale(.95)">${google}</g><rect x="15" y="17" width="16" height="14" rx="3" fill="#4285f4" stroke="white"/><path d="m18 27 4-4 3 3 3-2" fill="none" stroke="white" stroke-width="1.7"/><circle cx="26" cy="21" r="1.5" fill="white"/>`,
    'youtube':'<rect x="1" y="5" width="30" height="22" rx="7" fill="#ff0033"/><path d="m13 10 9 6-9 6z" fill="white"/>',
    'google-maps':'<path d="M16 1C9 1 5 6 5 12c0 8 9 17 11 19 2-2 11-11 11-19C27 6 23 1 16 1z" fill="#34a853"/><path d="M16 1C9 1 5 6 5 12c0 3 1 6 3 9L23 4a11 11 0 0 0-7-3z" fill="#4285f4"/><path d="m8 21 5-6-7-7c-2 4-1 8 2 13z" fill="#fbbc04"/><path d="m13 15 10-11 3 4-9 10z" fill="#ea4335"/><circle cx="16" cy="12" r="4" fill="white"/>',
    'google-scholar':'<path d="m1 12 15-10 15 10-15 10z" fill="#4285f4"/><path d="m16 2 15 10-15 10z" fill="#1967d2"/><circle cx="16" cy="22" r="8" fill="#a1c2fa"/><path d="M8 22a8 8 0 0 1 16 0z" fill="#4285f4"/>',
    'reddit':reddit,
    'reddit-google':`<g transform="scale(.8)">${reddit}</g><circle cx="24" cy="24" r="8" fill="white"/><g transform="translate(18 18) scale(.52)">${google}</g>`,
    'pdf-google':`<path d="M4 1h16l8 8v22H4z" fill="#e94235"/><path d="M20 1v8h8" fill="#ffb3ad"/><text x="16" y="22" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="10" font-weight="bold">PDF</text><circle cx="25" cy="7" r="7" fill="white"/><g transform="translate(20 2) scale(.44)">${google}</g>`
  };
  if (!Object.hasOwn(drawings,id)) return undefined;
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${drawings[id]}</svg>`);
}
function builtinIcon(name) {
  const drawings = {
    picture:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',
    pdf:'<path d="M6 3h8l4 4v14H6zM14 3v5h4"/><text x="12" y="17" text-anchor="middle" fill="white" stroke="none" font-family="sans-serif" font-size="7" font-weight="bold">PDF</text>',
    discussion:'<path d="M4 4h16v12H9l-5 4z"/><path d="M8 8h8M8 12h6"/>',
    map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
    book:'<path d="M12 5C9 3 6 3 3 4v16c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zm0 0v16"/>',
    search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
  };
  if (!Object.hasOwn(drawings,name)) throw new Error('Choose a supported built-in icon.');
  // A filled background keeps these icons legible in both light and dark themes.
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#536779"/><g transform="translate(2 2)" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${drawings[name]}</g></svg>`);
}
function iconUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('Enter a direct HTTPS image URL.');
  let url;
  try { url = new URL(value.trim()); } catch { throw new Error('Enter a direct HTTPS image URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Use an HTTPS image URL without a username or password.');
  return url.href;
}
function validateIcon(icon) {
  if (icon == null) return undefined;
  if (icon.kind === 'builtin' && Object.hasOwn(SES_ICON_NAMES, icon.name)) return {kind:'builtin',name:icon.name};
  if (icon.kind === 'url' && typeof icon.data === 'string' && icon.data.length <= 8192 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(icon.data))
    return {kind:'url',url:iconUrl(icon.url),data:icon.data};
  throw new Error('The saved icon is invalid.');
}
async function fetchCustomIcon(value, signal) {
  const url = iconUrl(value), controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort',abort,{once:true});
  // The deadline covers body download and image decoding, not just headers.
  let timer, image, objectUrl;
  const deadline = new Promise((_,reject) => {
    const fail = () => reject(new Error(signal?.aborted ? 'Icon loading canceled.' : 'Icon loading timed out. Try another image URL.'));
    controller.signal.addEventListener('abort',fail,{once:true});
    if (controller.signal.aborted) fail();
    timer = setTimeout(abort,8000);
  });
  try {
    return await Promise.race([deadline,(async()=>{
      const response = await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if (controller.signal.aborted) throw new Error('Icon loading canceled.');
      if (!response.ok || !response.url.startsWith('https:')) throw new Error('Could not download the icon. Use a direct HTTPS image link.');
      const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (!['image/png','image/jpeg','image/webp','image/gif','image/x-icon','image/vnd.microsoft.icon','image/svg+xml'].includes(type)) throw new Error('That link does not return a supported image.');
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Could not read the image.');
      const chunks = []; let size = 0;
      try {
        while (true) {
          const {done,value:chunk} = await reader.read(); if (done) break;
          size += chunk.length;
          if (size > 262144) throw new Error('Choose an image smaller than 256 KB.');
          chunks.push(chunk);
        }
      } finally { void reader.cancel().catch(()=>{}); }
      if (controller.signal.aborted) throw new Error('Icon loading canceled.');
      objectUrl = URL.createObjectURL(new Blob(chunks,{type})); image = new Image();
      await new Promise((resolve,reject)=> { image.onload=resolve; image.onerror=()=>reject(new Error('The image could not be decoded.')); image.src=objectUrl; });
      if (controller.signal.aborted) throw new Error('Icon loading canceled.');
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth > 4096 || image.naturalHeight > 4096) throw new Error('Choose an image no larger than 4096 pixels.');
      const canvas = document.createElementNS('http://www.w3.org/1999/xhtml','canvas'); canvas.width=32; canvas.height=32;
      const scale = Math.min(32/image.naturalWidth,32/image.naturalHeight), width=image.naturalWidth*scale, height=image.naturalHeight*scale;
      canvas.getContext('2d').drawImage(image,(32-width)/2,(32-height)/2,width,height);
      return validateIcon({kind:'url',url,data:canvas.toDataURL('image/png')});
    })()]);
  } finally {
    clearTimeout(timer); signal?.removeEventListener('abort',abort); controller.abort();
    if (image) { image.onload=image.onerror=null; image.src=''; }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

  // Selector-only configuration. Never writes to the browser search service.
const ENGINE_SETTINGS_PREF = 'extension.search-engine-select.engines';
const emptyEngineSettings = () => ({ version: 4, removed: [], hidden: [], custom: [], order: [], overrides: [] });
function engineKey(engine) {
  return engine ? (engine.sesId || `native:${engine.id || engine.name}`) : null;
}
function validateCustomEngine(value) {
  const name = typeof value?.name === 'string' ? value.name.trim() : '';
  const template = typeof value?.url === 'string' ? value.url.trim() : '';
  if (!name || name.length > 80) throw new Error('Enter an engine name of 1–80 characters.');
  if (template.length > 2048 || template.split('{searchTerms}').length !== 2) throw new Error('The search URL must contain {searchTerms} exactly once.');
  let url;
  try { url = new URL(template.replace('{searchTerms}', 'SES_QUERY_MARKER')); }
  catch { throw new Error('Enter a valid HTTPS search URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname || !/^https:\/\//i.test(template)) throw new Error('Use an HTTPS URL without a username or password.');
  if (url.host.includes('ses_query_marker') || url.hash.includes('SES_QUERY_MARKER') || !(url.pathname + url.search).includes('SES_QUERY_MARKER')) throw new Error('Place {searchTerms} in the URL path or query, not the host or fragment.');
  const icon = validateIcon(value.icon);
  return { id: value.id, name, url: template, ...(icon ? {icon} : {}) };
}
function readEngineSettings() {
  const raw = Services.prefs.getStringPref(ENGINE_SETTINGS_PREF, '');
  if (!raw) return { raw, settings: emptyEngineSettings(), error: '' };
  try {
    const value = JSON.parse(raw);
    if (![1, 2, 3, 4].includes(value?.version) || !Array.isArray(value.hidden) || !Array.isArray(value.custom) || value.hidden.length > 200 || value.custom.length > 100 || value.hidden.some(id => typeof id !== 'string')) throw new Error();
    const ids = new Set(), names = new Set();
    const custom = value.custom.map(item => {
      const engine = validateCustomEngine(item);
      if (typeof engine.id !== 'string' || !/^custom-[a-zA-Z0-9-]+$/.test(engine.id) || ids.has(engine.id) || names.has(engine.name.toLowerCase())) throw new Error();
      ids.add(engine.id); names.add(engine.name.toLowerCase()); return engine;
    });
    const order = value.version === 1 ? [] : value.order;
    const overrides = value.version === 1 ? [] : value.overrides;
    if (!Array.isArray(order) || order.length > 300 || order.some(id => typeof id !== 'string') || new Set(order).size !== order.length || !Array.isArray(overrides) || overrides.length > 200) throw new Error();
    const nativeIds = new Set();
    const checkedOverrides = overrides.map(item => {
      const engine = validateCustomEngine(item);
      if (typeof engine.id !== 'string' || !engine.id.startsWith('native:') || nativeIds.has(engine.id)) throw new Error();
      nativeIds.add(engine.id); return engine;
    });
    const removed = value.version < 4 ? value.hidden : value.removed;
    if (!Array.isArray(removed) || removed.length > 300 || removed.some(id => typeof id !== 'string')) throw new Error();
    return { raw, settings: { version: 4, removed: [...new Set(removed)], hidden: [...new Set(value.hidden)], custom, order, overrides: checkedOverrides }, error: '' };
  } catch {
    return { raw, settings: emptyEngineSettings(), error: 'Saved engine settings are invalid. They have been preserved. Reset them below to edit the list.' };
  }
}
function saveEngineSettings(settings, expectedRaw) {
  if (Services.prefs.getStringPref(ENGINE_SETTINGS_PREF, '') !== expectedRaw) throw new Error('Engine settings changed in another window. Close and reopen Configure.');
  const encoded = JSON.stringify(settings);
  if (new TextEncoder().encode(encoded).length > 524288) throw new Error('The engine list is too large. Remove some custom icons or engines first.');
  Services.prefs.setStringPref(ENGINE_SETTINGS_PREF, encoded);
}
function configuredEngine(item) {
  const preset = presetForEngine(item.id);
  const icon = item.icon;
  const defaultIcon = preset && item.url === preset.url ? defaultEngineIcon(preset.id) : undefined;
  return {
    name: item.name, sesId: item.id,
    sesIcon: icon, sesDefaultIcon: defaultIcon,
    // Configured URLs use their own origin, never a third-party favicon lookup.
    sesIconOrigin: new URL(item.url.replace('{searchTerms}', '')).origin,
    getSubmission(term) { return { uri: { spec: item.url.replace('{searchTerms}', encodeURIComponent(term)) }, postData: null }; }
  };
}
function orderedEngines(installed, settings) {
  const overrides = new Map(settings.overrides.map(item => [item.id, item]));
  const engines = [...installed.map(engine => overrides.has(engineKey(engine)) ? configuredEngine(overrides.get(engineKey(engine))) : engine), ...settings.custom.map(configuredEngine)];
  const rank = new Map(settings.order.map((id, index) => [id, index]));
  for (const [index, item] of SES_PRESETS.entries()) {
    const id = `custom-preset-${item.id}`;
    // Edits are stored in custom. Keep each extra in its original position
    // after user-added engines unless the user explicitly reordered it.
    if (!rank.has(id)) rank.set(id, settings.order.length + index + 1);
    // Keep existing edited entries and avoid duplicating a browser/custom engine.
    if (!engines.some(engine => engineKey(engine) === id || engine.name.toLowerCase() === item.name.toLowerCase() || engineTemplate(engine) === item.url))
      engines.push(configuredEngine({...item,id}));
  }
  const position = engine => rank.get(engineKey(engine)) ?? settings.order.length;
  return engines.sort((a, b) => position(a) - position(b));
}
async function allSearchEngines(forDetection = false) {
  const installed = await getVisibleEngines();
  const settings = readEngineSettings().settings;
  const configured = orderedEngines(installed, settings);
  if (!forDetection) return configured;
  // Google redirects the shipped Images endpoint from udm=2 to tbm=isch.
  // This is a detection alias only; user-edited URLs retain their own contract.
  const detection = configured.flatMap(engine => {
    if (engineKey(engine) !== 'custom-preset-google-images' || engineTemplate(engine) !== presetForEngine(engineKey(engine)).url) return [engine];
    return [engine, { ...engine, getSubmission(term) {
      return { uri: { spec: `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(term)}` }, postData: null };
    } }];
  });
  // Native URLs still identify a search after an override or removal from this selector.
  return [...detection, ...installed.filter(engine => settings.overrides.some(item => item.id === engineKey(engine)))];
}
function engineTemplate(engine) {
  const marker = 'SES_EDIT_QUERY_MARKER';
  try {
    const submission = engine.getSubmission(marker);
    if (submission?.postData) return '';
    const url = submission?.uri?.spec || '';
    return url.includes(marker) ? url.replace(marker, '{searchTerms}') : '';
  } catch { return ''; }
}

  // A query parameter alone is not evidence of a search engine. Match an actual
// configured GET submission's origin, path, query field and fixed mode values.
function searchUrlMatcher(engine) {
  const marker = 'SEARCH_TERM_PLACEHOLDER_E6A8D';
  const submission = engine.getSubmission(marker);
  if (!submission?.uri?.spec || submission.postData) return null;
  const template = new URL(submission.uri.spec);
  if (!['https:', 'http:'].includes(template.protocol) || template.username || template.password) return null;
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = (value, capture) => new RegExp(`^${value.split(marker).map(escape).join(capture)}$`, 's');
  const pathQuery = template.pathname.includes(marker);
  const queryFields = [...template.searchParams].filter(([,value]) => value.includes(marker));
  if (Number(pathQuery) + queryFields.length !== 1) return null;
  const queryField = queryFields[0];
  const pathPattern = pattern(template.pathname, '([^/]+)');
  const termPattern = queryField && pattern(queryField[1], '(.+)');
  // Native attribution/encoding values vary by entry point and may disappear
  // on redirect. User-configured fixed parameters remain exact constraints.
  const attribution = new Set(['t', 'client', 'source', 'sourceid', 'form', 'ie', 'oe', 'rlz']);
  const fixed = [...template.searchParams].filter(([key,value]) => !value.includes(marker) && (engine.sesId || !attribution.has(key.toLowerCase())));
  const fixedGroups = [...new Set(fixed.map(([key]) => key))].map(key => [key, fixed.filter(([name]) => name === key).map(([,value]) => value).sort()]);
  // A literal prefix/suffix around the term (site:reddit.com, filetype:pdf)
  // identifies a more specific mode than the same endpoint's general search.
  const wrappedTerm = queryField ? queryField[1].replace(marker,'').length : 0;
  return {engine, specificity: fixed.length + Number(wrappedTerm > 0), match(url) {
    if (url.origin !== template.origin || url.username || url.password) return null;
    const path = url.pathname.match(pathPattern);
    if (!path || fixedGroups.some(([key,expected]) => {
      const actual = url.searchParams.getAll(key).sort();
      return actual.length !== expected.length || actual.some((value,index) => value !== expected[index]);
    })) return null;
    let term;
    if (pathQuery) {
      try { term = decodeURIComponent(path[1]); } catch { return null; }
    } else {
      const values = url.searchParams.getAll(queryField[0]);
      if (values.length !== 1) return null;
      term = values[0].match(termPattern)?.[1];
    }
    return term?.trim() ? {engine, term: term.trim()} : null;
  }};
}

  function createEngineSettings(container) {
  const element = (tag, text) => {
    const node = document.createElementNS('http://www.w3.org/1999/xhtml', tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const dialog = element('section'); dialog.id = 'ses-engine-manager';
  dialog.setAttribute('aria-labelledby', 'ses-manager-heading');
  const heading = element('h2', 'Search Engines'); heading.id = 'ses-manager-heading';
  const intro = element('p', 'Uncheck an engine to hide it. Drag the handle or use Move up and Move down to change the order. These choices only affect the selector.');
  const error = element('p'); error.dataset.sesError = ''; error.setAttribute('role', 'alert');
  const list = element('div'); list.className = 'ses-manager-list';
  const removed = element('details'); removed.className = 'ses-removed-engines';
  const removedSummary = element('summary', 'Removed Engines');
  const removedList = element('div'); removed.append(removedSummary, removedList);
  const form = element('form'); form.noValidate = true;
  const nameLabel = element('label', 'Engine Name');
  const name = element('input'); name.name = 'ses-name'; name.maxLength = 80; nameLabel.append(name);
  const urlLabel = element('label', 'Search URL ({searchTerms} Marks Your Words)');
  const url = element('input'); url.name = 'ses-url'; url.type = 'url'; url.dir = 'ltr'; url.maxLength = 2048; url.placeholder = 'https://example.com/search?q={searchTerms}'; urlLabel.append(url);
  const add = element('button', 'Add engine'); add.type = 'submit'; add.dataset.sesAction = 'add';
  const cancel = element('button', 'Cancel edit'); cancel.type = 'button'; cancel.hidden = true;
  const iconLabel = element('label','Icon');
  const iconChoice = element('select'); iconChoice.name='ses-icon';iconLabel.append(iconChoice);
  for (const [value,text] of [['default','Automatic (Default)'],...Object.entries(SES_ICON_NAMES).map(([id,label])=>[`builtin:${id}`,label]),['url','Image From a Web Address']]) {
    const option=element('option',text);option.value=value;iconChoice.append(option);
  }
  const imageLabel = element('label','Image Address'); imageLabel.hidden=true;
  const imageUrl = element('input'); imageUrl.name='ses-icon-url'; imageUrl.type='url';imageUrl.dir='ltr';imageUrl.maxLength=2048;
  imageUrl.placeholder='https://example.com/icon.png';imageLabel.append(imageUrl);
  const iconTools = element('div'); iconTools.className='ses-icon-tools';
  const preview = element('img'); preview.className='ses-icon-preview';preview.alt='Icon preview';preview.hidden=true;
  const load = element('button','Load preview'); load.type='button';load.dataset.sesAction='preview-icon';load.hidden=true;
  const resetIcon = element('button','Reset to default'); resetIcon.type='button';resetIcon.dataset.sesAction='reset-icon';
  const iconStatus = element('span');iconStatus.setAttribute('role','status');
  iconTools.append(preview,load,resetIcon,iconStatus);
  const iconHint = element('p','Paste the address of an HTTPS image (up to 256 KB), then choose Load preview. The image is saved with your settings, so it also works offline.'); iconHint.hidden=true;
  const formActions = element('div');formActions.className='ses-manager-actions';formActions.append(add,cancel);
  form.append(nameLabel, urlLabel, iconLabel, imageLabel, iconTools, iconHint, formActions);
  const reset = element('button', 'Back up and reset invalid settings'); reset.type = 'button'; reset.hidden = true;
  let revision = 0, rendered, editing = null, editRaw, dragging = null, disposed = false;
  let iconDraft, previewController, draftRevision = 0, saving = false;
  function cancelPreview() { previewController?.abort();previewController=null;add.disabled=saving || !!rendered?.error; }
  function changeDraft() { ++draftRevision;cancelPreview(); }
  function updateIconPreview() {
    cancelUrlPreview();
    const custom = iconChoice.value === 'url';
    imageLabel.hidden=load.hidden=iconHint.hidden=!custom;
    load.textContent=iconDraft?.kind==='url' && iconDraft.url===imageUrl.value.trim()?'Refresh icon':'Load preview';
    preview.hidden=false; iconStatus.textContent='';
    // A new choice owns the preview: drop a pending Zen icon lookup and its
    // fallbacks, so a late result can't replace the icon chosen here.
    preview.sesIconToken=null; preview.onerror=null;
    if (iconChoice.value.startsWith('builtin:')) preview.src=builtinIcon(iconChoice.value.slice(8));
    else if(custom && iconDraft?.url===imageUrl.value.trim()) preview.src=iconDraft.data;
    else if(custom) { preview.hidden=true;preview.removeAttribute('src'); }
    else setSearchEngineIcon(preview,automaticEngine());
  }
  // Automatic: the icon the engine gets when saved with the address now in the
  // Search URL box. An address that isn't valid yet keeps the saved engine's icon.
  function automaticEngine() {
    const item = rendered && [...rendered.settings.custom,...rendered.settings.overrides].find(item=>item.id===editing);
    const original = presetForEngine(editing);
    const saved = item ? configuredEngine({...item,icon:undefined}) : original ? configuredEngine({...original,id:editing}) : editingNative;
    const draft = url.value.trim(), savedUrl = item?.url ?? original?.url ?? (editingNative ? engineTemplate(editingNative) : undefined);
    if (draft === savedUrl) return saved;
    try { return configuredEngine({...validateCustomEngine({id:editing || 'custom-draft',name:name.value.trim() || 'Engine',url:draft}),icon:undefined}); }
    catch { return saved; }
  }
  // Typing an address redraws the Automatic icon once typing pauses, so partial
  // addresses send no icon requests. Any other redraw (a new edit, Cancel edit,
  // closing the window, either reset) cancels a pending one. The redraw itself
  // also does nothing unless it is still the latest, the same edit is still open
  // and Sine's dialog is still open: the timer can fire after the dialog has
  // closed but before its close handler runs.
  let urlPreviewTimer = 0, urlPreviewGeneration = 0;
  function cancelUrlPreview() { clearTimeout(urlPreviewTimer); urlPreviewTimer = 0; ++urlPreviewGeneration; }
  url.addEventListener('input',()=>{
    cancelUrlPreview();
    if (iconChoice.value !== 'default') return;
    const generation = urlPreviewGeneration, edit = editing;
    urlPreviewTimer = setTimeout(()=>{
      const host = dialog.closest('dialog');
      if (disposed || generation !== urlPreviewGeneration || edit !== editing || !dialog.isConnected
        || (host && !host.open) || iconChoice.value !== 'default') return;
      updateIconPreview();
    },500);
  });
  let editingNative;
  function resetIconDraft() { changeDraft();iconDraft=undefined;imageUrl.value='';iconChoice.value='default';updateIconPreview(); }
  iconChoice.addEventListener('change',()=>{changeDraft();updateIconPreview();});
  imageUrl.addEventListener('input',()=>{changeDraft();updateIconPreview();});
  name.addEventListener('input',changeDraft);url.addEventListener('input',changeDraft);
  resetIcon.addEventListener('click',resetIconDraft);
  async function downloadPreview() {
    cancelPreview();
    const token=draftRevision, controller=new AbortController();previewController=controller;
    add.disabled=true;
    iconStatus.textContent='Loading icon…';
    try {
      const icon=await fetchCustomIcon(imageUrl.value,controller.signal);
      if(disposed || !dialog.isConnected || token!==draftRevision || controller.signal.aborted) return null;
      iconDraft=icon;imageUrl.value=icon.url;updateIconPreview();iconStatus.textContent='Preview ready. Save engine to keep it.';
      return icon;
    } catch(problem) {
      if(!disposed && token===draftRevision && !controller.signal.aborted) iconStatus.textContent=problem.message;
      throw problem;
    } finally { if(previewController===controller) {previewController=null;add.disabled=saving || !!rendered?.error;} }
  }
  load.addEventListener('click',()=>{void downloadPreview().catch(()=>{});});
  const dragType = 'application/x-ses-engine-reorder';
  function clearDropIndicator() {
    for (const row of list.querySelectorAll('[data-ses-drop]')) delete row.dataset.sesDrop;
  }
  function cancelDrag() {
    dragging = null; clearDropIndicator();
    for (const row of list.querySelectorAll('.ses-reordering')) row.classList.remove('ses-reordering');
  }
  const onDragKey = event => { if (event.key === 'Escape') cancelDrag(); };
  document.addEventListener('keydown', onDragKey, true);
  document.addEventListener('dragend', cancelDrag);
  document.addEventListener('drop', cancelDrag);
  list.addEventListener('dragleave', event => { if (!list.contains(event.relatedTarget)) clearDropIndicator(); });
  function clearEdit() { error.textContent = rendered?.error || ''; editing = null; editingNative=undefined;editRaw = undefined; name.value = ''; url.value = ''; add.textContent = 'Add engine'; cancel.hidden = true; resetIconDraft(); }
  cancel.addEventListener('click', clearEdit);
  // Sine builds every mod's card before the user opens Configure. Wait until
  // the list is on screen before asking for icons, including site favicons.
  const pendingIcons = new Map();
  function rowIcon(engine) {
    const img = element('img');
    img.alt = ''; img.draggable = false;
    pendingIcons.set(img, engine);
    return img;
  }
  function showIcons() {
    const host = dialog.closest('dialog');
    if (disposed || !dialog.isConnected || (host && !host.open)) return;
    for (const [img, engine] of pendingIcons) {
      if (!removed.open && removed.contains(img)) continue;
      pendingIcons.delete(img);
      setSearchEngineIcon(img, engine, () => {
        // A native lookup or a failed image can finish after a section closes.
        if ((!host || host.open) && (removed.open || !removed.contains(img))) return true;
        pendingIcons.set(img, engine);
        return false;
      });
    }
  }
  removed.addEventListener('toggle', showIcons);
  async function render() {
    cancelDrag();
    // A gear click both opens the dialog and refreshes the list. Drop the
    // previous queue before the open observer gets a chance to run it.
    pendingIcons.clear();
    const currentRevision = ++revision;
    const state = readEngineSettings();
    let engines;
    try { engines = await getVisibleEngines(); }
    catch { if (dialog.isConnected) error.textContent = 'Could not load Zen’s search engines. Close and try again.'; return; }
    if (!dialog.isConnected || currentRevision !== revision) return;
    rendered = state;
    error.textContent = state.error; reset.hidden = !state.error;
    add.disabled = !!state.error || saving || !!previewController;
    // Rebuilding the rows removes the focused control. Match its replacement
    // by engine, even when it moved. Don't steal focus from a draft.
    const focused = document.activeElement;
    const focusRow = dialog.contains(focused) ? focused.closest('.ses-manager-row') : null;
    const focusKey = focusRow?.dataset.sesEngine;
    const focusIndex = focusRow ? [...list.children].indexOf(focusRow) : -1;
    let restoreFocus;
    list.replaceChildren();
    removedList.replaceChildren();
    const { settings } = state;
    const mutate = change => {
      try {
        const next = JSON.parse(JSON.stringify(settings)); change(next);
        saveEngineSettings(next, state.raw);
        // An edit based on this revision can include this window's own list
        // change. Never advance a draft that was already stale after refresh.
        if (editing && editRaw === state.raw) editRaw = JSON.stringify(next);
        // Keep the saved list available if Save precedes the asynchronous
        // engine-service refresh, so the draft cannot undo this list change.
        rendered = { ...state, raw: JSON.stringify(next), settings: next };
        render();
      } catch (problem) { error.textContent = problem.message; }
    };
    const ordered = orderedEngines(engines, settings);
    const active = ordered.filter(engine => !settings.removed.includes(engineKey(engine)));
    const hiddenEngines = ordered.filter(engine => settings.removed.includes(engineKey(engine)));
    removed.hidden = !hiddenEngines.length;
    removedSummary.textContent = `Removed Engines (${hiddenEngines.length})`;
    for (const engine of hiddenEngines) {
      const key = engineKey(engine);
      const row = element('div'); row.className = 'ses-manager-row'; row.dataset.sesEngine = key;
      const restore = element('button', 'Restore'); restore.type = 'button'; restore.disabled = !!state.error;
      restore.dataset.sesAction = 'restore-native'; restore.setAttribute('aria-label', `Restore ${engine.name}`);
      restore.addEventListener('click', () => mutate(next => { next.hidden = next.hidden.filter(id => id !== key); next.removed = next.removed.filter(id => id !== key); }));
      row.append(rowIcon(engine), element('span', engine.name), restore); removedList.append(row);
    }
    for (const [index, engine] of active.entries()) {
      const row = element('div'); row.className = 'ses-manager-row';
      const key = engineKey(engine), native = key.startsWith('native:'); row.dataset.sesEngine = key;
      const handle = element('span', '⠿'); handle.className = 'ses-reorder-handle';
      handle.draggable = !state.error; handle.title = `Drag to reorder ${engine.name}`;
      handle.setAttribute('aria-hidden', 'true'); row.append(handle);
      handle.addEventListener('dragstart', event => {
        cancelDrag();
        if (state.error || !event.dataTransfer || !row.isConnected || currentRevision !== revision) { event.preventDefault(); return; }
        const token = crypto.randomUUID();
        event.dataTransfer.setData(dragType, token); event.dataTransfer.effectAllowed = 'move';
        dragging = { key, token, revision: currentRevision }; row.classList.add('ses-reordering');
      });
      const internalDrag = event => dragging?.revision === currentRevision && currentRevision === revision && row.isConnected &&
        event.dataTransfer && !event.dataTransfer.files?.length && Array.from(event.dataTransfer.types || []).includes(dragType);
      const dropSide = event => {
        const bounds = row.getBoundingClientRect();
        return event.clientY < bounds.top + bounds.height / 2 ? 'before' : 'after';
      };
      row.addEventListener('dragover', event => {
        clearDropIndicator();
        if (!internalDrag(event) || dragging.key === key) return;
        event.preventDefault(); event.dataTransfer.dropEffect = 'move'; row.dataset.sesDrop = dropSide(event);
      });
      row.addEventListener('drop', event => {
        const source = dragging?.key;
        const valid = internalDrag(event) && event.dataTransfer.getData(dragType) === dragging.token;
        const side = dropSide(event); cancelDrag();
        if (!valid || source === key) return;
        event.preventDefault();
        const activeIds = active.map(engineKey), reordered = activeIds.filter(id => id !== source);
        reordered.splice(reordered.indexOf(key) + (side === 'after' ? 1 : 0), 0, source);
        if (reordered.every((id, position) => id === activeIds[position])) return;
        mutate(next => {
          // Retain removed engines' slots so restoring one preserves its position.
          let position = 0;
          const ids = ordered.map(engineKey).map(id => settings.removed.includes(id) ? id : reordered[position++]);
          next.order = [...ids, ...next.order.filter(id => !ids.includes(id))];
        });
      });
      const label = element('label'); label.className = 'ses-manager-label';
      {
        const checkbox = element('input'); checkbox.type = 'checkbox'; checkbox.disabled = !!state.error;
        checkbox.checked = !settings.hidden.includes(key); checkbox.setAttribute('aria-label', `Show ${engine.name} in selector`);
        checkbox.addEventListener('change', () => mutate(next => {
          next.hidden = next.hidden.filter(id => id !== key);
          if (!checkbox.checked) next.hidden.push(key);
        }));
        label.append(checkbox);
      }
      label.append(rowIcon(engine), element('span', engine.name)); row.append(label);
      const actions = element('div'); actions.className = 'ses-manager-actions'; row.append(actions);
      const button = (text, action, callback) => {
        const control = element('button', text); control.type = 'button'; control.dataset.sesAction = action;
        control.disabled = !!state.error; control.setAttribute('aria-label', `${text} ${engine.name}`);
        control.addEventListener('click', callback); actions.append(control); return control;
      };
      for (const [action, text, delta] of [['up', 'Move up', -1], ['down', 'Move down', 1]]) {
        const control = button(text, action, () => mutate(next => {
          const ids = ordered.map(engineKey), current = ids.indexOf(key), target = ids.indexOf(engineKey(active[index + delta]));
          [ids[current], ids[target]] = [ids[target], ids[current]];
          next.order = [...ids, ...next.order.filter(id => !ids.includes(id))];
        }));
        control.disabled ||= index + delta < 0 || index + delta >= active.length;
      }
      button('Edit', 'edit', () => {
        error.textContent = state.error;
        changeDraft();editingNative=engine;
        editing = key; editRaw = state.raw; name.value = engine.name; url.value = engineTemplate(engine);
        iconDraft=[...settings.custom,...settings.overrides].find(item=>item.id===key)?.icon;
        iconChoice.value=iconDraft?.kind==='builtin'?`builtin:${iconDraft.name}`:iconDraft?.kind==='url'?'url':'default';
        imageUrl.value=iconDraft?.kind==='url'?iconDraft.url:'';updateIconPreview();
        add.textContent = 'Save engine'; cancel.hidden = false; name.focus();
      });
      button('Remove', native ? 'remove-native' : 'remove-custom', () => mutate(next => {
        if (native || presetForEngine(key)) {
          next.removed = [...next.removed.filter(id => id !== key), key];
          next.hidden = next.hidden.filter(id => id !== key);
          next.hidden.push(key);
        } else {
          // A manually added equivalent may have suppressed a shipped default.
          // Removing it must not immediately make that default reappear.
          for (const item of SES_PRESETS) if (item.name.toLowerCase() === engine.name.toLowerCase() || item.url === engineTemplate(engine)) {
            const defaultId = `custom-preset-${item.id}`;
            if (!next.removed.includes(defaultId)) next.removed.push(defaultId);
            if (!next.hidden.includes(defaultId)) next.hidden.push(defaultId);
          }
          next.custom = next.custom.filter(item => item.id !== key);
          next.hidden = next.hidden.filter(id => id !== key);
          next.order = next.order.filter(id => id !== key);
        }
        if (editing === key) clearEdit();
      }));
      list.append(row);
      if (key === focusKey) {
        const same = [...actions.children].find(b => b.dataset.sesAction === focused.dataset.sesAction);
        restoreFocus = same && !same.disabled ? same : label.querySelector('input');
      }
    }
    // After Remove, never leave the next engine's Remove button under Enter.
    if (!restoreFocus && focusIndex >= 0) {
      const neighbor = list.children[focusIndex] || list.lastElementChild;
      restoreFocus = neighbor?.querySelector('input') || (removed.hidden ? name : removedSummary);
    }
    showIcons();
    restoreFocus?.focus();
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if(saving || previewController) return;
    const token=draftRevision;
    saving=true;add.disabled=true;
    try {
      if (!rendered || rendered.error) throw new Error('Reset the invalid settings before adding engines.');
      if (!editing && rendered.settings.custom.length >= 100) throw new Error('The selector supports up to 100 custom engines.');
      // Capture the revision before a network wait; a late download must never
      // overwrite another window's changes or a newly opened editor.
      const expectedRaw=editing?editRaw:rendered.raw;
      const next = JSON.parse(JSON.stringify(rendered.settings));
      const engine = validateCustomEngine({ id: editing || `custom-${crypto.randomUUID()}`, name: name.value, url: url.value });
      if(iconChoice.value.startsWith('builtin:')) engine.icon={kind:'builtin',name:iconChoice.value.slice(8)};
      else if(iconChoice.value==='url') {
        engine.icon=iconDraft?.url===iconUrl(imageUrl.value)?iconDraft:await downloadPreview();
        if(disposed || token!==draftRevision || !engine.icon) return;
      }
      const native = engine.id.startsWith('native:');
      if (!native && rendered.settings.custom.some(item => item.id !== editing && item.name.toLowerCase() === engine.name.toLowerCase())) throw new Error('A custom engine with that name already exists.');
      const collection = native ? 'overrides' : 'custom';
      const existing = next[collection].findIndex(item => item.id === engine.id);
      if (collection === 'custom' && existing < 0 && next.custom.length >= 100) throw new Error('The selector supports up to 100 custom engines.');
      if (existing < 0) next[collection].push(engine);
      else next[collection][existing] = engine;
      saveEngineSettings(next, expectedRaw); clearEdit(); render();
    } catch (problem) { if(!disposed && token===draftRevision) error.textContent = problem.message; }
    finally {saving=false;add.disabled=!!rendered?.error;}
  });
  reset.addEventListener('click', () => {
    if (!rendered?.error) return;
    try {
      if (Services.prefs.getStringPref(ENGINE_SETTINGS_PREF, '') !== rendered.raw) throw new Error('Settings changed in another window. Close and reopen Configure.');
      Services.prefs.setStringPref(`${ENGINE_SETTINGS_PREF}-backup`, rendered.raw);
      // The settings an edit came from are gone: end it, with its pending icon redraw.
      saveEngineSettings(emptyEngineSettings(), rendered.raw); clearEdit(); render();
    } catch (problem) { error.textContent = problem.message; }
  });
  dialog.append(heading, intro, list, removed, error, form, reset);
  container.append(dialog); render();
  return {element:dialog,refresh:render,showIcons,reset(){clearEdit();removed.open=false;render();},destroy(){
    disposed=true;cancelUrlPreview();changeDraft();++revision;cancelDrag();document.removeEventListener('keydown',onDragKey,true);
    document.removeEventListener('dragend',cancelDrag);document.removeEventListener('drop',cancelDrag);dialog.remove();
  }};
}

  // A live preview of the selector, shown in the settings above Selector Size. It
// is drawn by the selector's own style rules (style.css gives .ses-preview-* the
// rules of the real selector's parts), so Selector Size and Selector Colours
// change it exactly as they change the real one, at once. Each row shows it at
// rest and as when you point at it. For Automatic colours style.css shows two
// rows, one in a light and one in a dark colour scheme ("In light Zen", "In dark
// Zen"), so the preview never has to know which one Zen uses at the moment.
function createSelectorPreview() {
  const HTML = 'http://www.w3.org/1999/xhtml';
  const make = (tag, className, text) => {
    const node = document.createElementNS(HTML, tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const element = make('div'); element.id = 'ses-selector-preview';
  element.setAttribute('aria-hidden', 'true');
  const caption = make('p', 'ses-preview-caption', 'Actual size, before and after you point at the button.');
  element.append(caption);
  const engines = [];
  for (const [scheme, label] of [['light', 'In light Zen'], ['dark', 'In dark Zen']]) {
    const group = make('div', 'ses-preview-scheme'); group.dataset.scheme = scheme;
    const pages = make('div', 'ses-preview-pages');
    for (const state of ['', ' options-visible']) {
      const page = make('div', 'ses-preview-page');
      const selector = make('div', 'ses-preview-selector' + state);
      const engine = make('button', 'ses-preview-engine'); engine.type = 'button'; engine.tabIndex = -1;
      selector.append(engine, make('div', 'ses-preview-handle'));
      page.append(selector); pages.append(page);
      engines.push(engine);
    }
    group.append(make('p', 'ses-preview-scheme-label', label), pages);
    element.append(group);
  }
  let revision = 0, disposed = false, active = false, engine = null, images = [], iconState = 'none';

  // Stops an image's icon work: its fallback chain (onerror), a pending lookup of
  // the engine's own icon (sesIconToken), the copy handler, and its source.
  function stopImage(img) {
    img.onerror = null; img.onload = null; img.sesIconToken = null;
    img.removeAttribute('src');
  }

  // The engine icon loads only while the preview can be seen (settings open, the
  // selector on), once, into the first image; the others copy what it shows.
  function drawIcon() {
    if (disposed || !active || iconState !== 'none' || !images.length || !images[0].isConnected) return;
    const [first, ...copies] = images;
    iconState = 'loading';
    first.onload = () => {
      if (disposed || !active || images[0] !== first) return;
      first.onload = null;
      iconState = 'done';
      for (const copy of copies) { copy.setAttribute('referrerpolicy', 'no-referrer'); copy.src = first.currentSrc || first.src; }
    };
    if (engine) setSearchEngineIcon(first, engine); else first.src = genericSearchIcon;
  }
  // New, empty images; the old ones stop.
  function setImages() {
    images.forEach(stopImage);
    images = engines.map(() => make('img'));
    iconState = 'none';
    engines.forEach((holder, i) => holder.replaceChildren(images[i], make('span', '', engine?.name || 'Search')));
  }

  // Your default engine (Zen's address bar one) when the selector offers it,
  // otherwise the first engine in the selector's list.
  async function updateEngine() {
    const mine = ++revision;
    let next = null;
    try {
      const settings = readEngineSettings().settings, hidden = new Set([...settings.hidden, ...settings.removed]);
      const visible = (await allSearchEngines()).filter(item => !hidden.has(engineKey(item)));
      let fallback = null;
      try { fallback = await (await getSearchService()).getDefault(); } catch {}
      next = visible.find(item => fallback && engineKey(item) === engineKey(fallback)) ?? visible[0] ?? null;
    } catch {}
    if (disposed || mine !== revision) return;
    engine = next;
    setImages();
    drawIcon();
  }

  setImages();
  updateEngine();
  return {
    element,
    refresh() { updateEngine(); },
    // Seen on the page: the settings open and the selector on. Hidden, an icon
    // that hasn't finished is dropped.
    setActive(on) {
      if (disposed || active === !!on) return;
      active = !!on;
      if (active) drawIcon();
      else if (iconState === 'loading') setImages();
    },
    destroy() {
      if (disposed) return;
      disposed = true; ++revision;
      images.forEach(stopImage);
      element.remove();
    },
  };
}

  // Mount dynamic engine controls in Sine's existing Configure dialog.
function mountSineSettings() {
  let controls, container, dialog, configureButton, preview, dialogObserver, disposed = false;
  // Sine checks a row's condition before the row is on the page, so on opening it
  // shows these rows even when the selector is off. Apply the condition here too
  // (Sine's own observer does the same after a change).
  const ENABLED = 'extension.search-engine-select.enabled';
  const DEPENDENT = ['size', 'theme', 'open-in-new-tab'].map(n => '#extension-search-engine-select-' + n);
  const SIZE_ROW = '#extension-search-engine-select-size';
  function syncRows() {
    controls?.showIcons();
    const on = Services.prefs.getBoolPref(ENABLED, false);
    for (const id of DEPENDENT) { const row = container?.querySelector(id); if (row) row.style.display = on ? 'flex' : 'none'; }
    // The live preview sits just above Selector Size and shows with it.
    const size = container?.querySelector(SIZE_ROW);
    if (preview && size && preview.element.nextElementSibling !== size) size.before(preview.element);
    if (preview) {
      preview.element.hidden = !on;
      // Its engine icon loads only while it can be seen: settings open, selector on.
      preview.setActive(on && !!dialog?.open && preview.element.isConnected);
    }
  }
  const enabledObserver = {observe: syncRows};
  const style = document.createElementNS('http://www.w3.org/1999/xhtml', 'link');
  style.rel = 'stylesheet'; style.href = 'chrome://sine/content/search-engine-select/style.css';
  document.documentElement.append(style);
  const reset = () => controls?.reset();
  function unmount() {
    dialog?.removeEventListener('close', reset);
    dialogObserver?.disconnect();
    configureButton?.removeEventListener('click', reset);
    controls?.destroy(); preview?.destroy();
    controls = preview = container = dialog = configureButton = dialogObserver = null;
  }
  function mount() {
    if (disposed) return;
    const next = document.querySelector('[mod-id="search-engine-select"] .sineItemPreferenceDialogContent');
    if (next === container && controls?.element.isConnected) {
      // Sine appends its own preferences asynchronously after building the card.
      if (container.lastElementChild !== controls.element) container.append(controls.element);
      syncRows();
      return;
    }
    unmount(); if (!next) return;
    container = next; controls = createEngineSettings(container);
    try { preview = createSelectorPreview(); } catch { preview = null; }
    dialog = container.closest('dialog'); dialog?.addEventListener('close', reset);
    if (dialog) { dialogObserver = new MutationObserver(syncRows); dialogObserver.observe(dialog, {attributes: true, attributeFilter: ['open']}); }
    configureButton = container.closest('[mod-id]')?.querySelector('.sineItemConfigureButton');
    configureButton?.addEventListener('click', reset);
    syncRows();
  }
  const observer = new MutationObserver(mount);
  observer.observe(document.documentElement, {childList: true, subtree: true});
  const engineObserver = {observe() { controls?.refresh(); preview?.refresh(); }};
  const listObserver = {observe() { preview?.refresh(); }};
  Services.obs.addObserver(engineObserver, 'browser-search-engine-modified');
  Services.prefs.addObserver(ENABLED, enabledObserver);
  Services.prefs.addObserver(ENGINE_SETTINGS_PREF, listObserver);
  mount();
  return {destroy() {
    if (disposed) return; disposed = true; observer.disconnect();
    Services.obs.removeObserver(engineObserver, 'browser-search-engine-modified');
    Services.prefs.removeObserver(ENABLED, enabledObserver);
    Services.prefs.removeObserver(ENGINE_SETTINGS_PREF, listObserver);
    unmount(); style.remove();
  }};
}


  // utils/search-service.js
  var _searchService;
  async function getSearchService() {
    if (_searchService)
      return _searchService;
    let { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
    return _searchService = SearchService, _searchService;
  }
  async function getVisibleEngines() {
    return (await getSearchService()).getVisibleEngines();
  }

  // utils/open-link.js
  // Only the destinations handleEngineClick passes; anything else (or a failed
  // Glance) falls back to a foreground tab.
  async function openLink(url, where) {
    if (!url)
      return !1;
    // A new tab (including a search redirected out of a pin) should keep
    // the search page's container, like following a link on that page.
    const userContextId = gBrowser.selectedTab?.userContextId;
    switch (where) {
      case "current tab":
        return openTrustedLinkIn(url, "current", { userContextId }), !0;
      case "background tab":
        return openTrustedLinkIn(url, "tab", { inBackground: !0, relatedToCurrent: !0, userContextId }), !0;
      case "glance": {
        let manager = window.gZenGlanceManager;
        if (manager?.openGlance)
          try {
            let tabboxRect = gBrowser.tabbox?.getBoundingClientRect(), clickPosition = window.gZenUIManager?._lastClickPosition ?? {
              clientX: tabboxRect ? tabboxRect.width / 2 : window.innerWidth / 2,
              clientY: tabboxRect ? tabboxRect.height / 2 : window.innerHeight / 2
            };
            return manager.openGlance({
              url,
              ...clickPosition,
              width: 0,
              height: 0,
              triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()
            }), !0;
          } catch {
            break;
          }
        break;
      }
      default:
        break;
    }
    return openTrustedLinkIn(url, "tab", { userContextId }), !1;
  }

  // search-engine-select/index.js
  var SearchEngineSwitcher = {
    _container: null,
    _engineSelect: null,
    _engineOptions: null,
    _selectionFade: null,
    _dragHandle: null,
    _engineCache: [],
    _currentSearchInfo: null,
    _isDragging: !1,
    _startY: 0,
    _initialTop: 0,
    _boundListeners: {},
    _progressListener: null,
    _resizeObserver: null,
    _generation: 0,
    _initializing: null,
    _disposed: false,
    _timers: new Set(),
    _positionTimer: null,
    _engineRevision: 0,
    _retryCount: 0,
    _pane: null,
    _preferredTop: '60%',
    // A failed start (search service not ready, module import failure) is
    // retried a bounded number of times with increasing delays. A later
    // engine-modified notification or re-enabling also restarts it.
    _retryDelays: [1000, 2000, 4000, 8000, 16000],
    init() {
      if (this._disposed || !PREFS2.enabled || this._container) return;
      if (this._initializing) return this._initializing;
      const generation = ++this._generation;
      const pending = (async () => {
        await this.buildEngineRegexCache(generation);
        if (generation !== this._generation || this._disposed || !PREFS2.enabled) return;
        this.createUI();
        this.attachEventListeners();
        await this.populateEngineList();
        if (generation !== this._generation || !this._container) return;
        this.updateSwitcherVisibility();
        this._retryCount = 0;
      })().catch(error => {
        PREFS2.debugError('Initialization failed', error);
        if (generation !== this._generation) return;
        this.destroy();
        this.scheduleRetry();
      }).finally(() => {
        if (this._initializing === pending) this._initializing = null;
      });
      this._initializing = pending;
      return pending;
    },
    scheduleRetry() {
      if (this._disposed || !PREFS2.enabled || this._retryCount >= this._retryDelays.length) return;
      const timer = setTimeout(() => {
        this._timers.delete(timer);
        if (!this._disposed && PREFS2.enabled) this.init();
      }, this._retryDelays[this._retryCount++]);
      this._timers.add(timer);
    },
    destroy() {
      ++this._generation;
      this.hideOptionsOnClickOutside();
      this._initializing = null;
      for (const timer of this._timers) clearTimeout(timer);
      this._timers.clear();
      this._positionTimer = null;
      this._isDragging = false;
      this._pane = null;
      this._container?.remove(), this.removeEventListeners(), this._container = null, this._engineSelect = null, this._engineOptions = null, this._dragHandle = null, PREFS2.debugLog("Destroyed successfully.");
    },
    // Coalesce delayed repositioning: a burst of tab closes leaves one timer.
    schedulePosition() {
      if (this._positionTimer) {
        clearTimeout(this._positionTimer);
        this._timers.delete(this._positionTimer);
      }
      const timer = this._positionTimer = setTimeout(() => {
        this._timers.delete(timer);
        if (this._positionTimer === timer) this._positionTimer = null;
        if (!this._disposed && this._container) this.updatePosition();
      }, 500);
      this._timers.add(timer);
    },
    isVisible() {
      return this._container?.style.display === "flex";
    },
    async buildEngineRegexCache(generation = this._generation) {
      const revision = ++this._engineRevision;
      const engines = await allSearchEngines(true);
      if (generation !== this._generation || revision !== this._engineRevision) return;
      const cache = [];
      for (const engine of engines) {
        try {
          const matcher = searchUrlMatcher(engine);
          if (matcher) cache.push(matcher);
        } catch (error) { PREFS2.debugError(`Failed to process engine ${engine.name}`, error); }
      }
      // Prefer specific modes (for example Images) over a general search at the
      // same endpoint, independently of the user's display order.
      this._engineCache = cache.sort((a,b) => b.specificity - a.specificity);
    },
    matchUrl(value) {
      let url;
      try { url = new URL(value); } catch { return null; }
      for (const matcher of this._engineCache) {
        const result = matcher.match(url);
        if (result) return result;
      }
      return null;
    },
    updateSwitcherVisibility() {
      this._currentSearchInfo = this.matchUrl(gBrowser.selectedBrowser.currentURI.spec);
      if (this._currentSearchInfo && this._engineOptions?.childElementCount) this._show();
      else this._hide();
    },
    _show() {
      if (!this._container)
        return;
      const appearing = !this.isVisible();
      if (appearing) this._container.style.display = "flex";
      // Let the old name fade out before a differently sized one replaces it.
      if (!this._selectionFade) this.updateSelectedEngineDisplay();
      // Layout reads happen only while visible; re-check the saved position
      // whenever the selector reappears, since the window may have changed.
      if (appearing) this.applyPosition();
      this.handleSplitOrGlance();
    },
    _hide() {
      this.cancelDrag();
      if (!this._container)
        return;
      this.hideOptionsOnClickOutside();
      if (this._container.style.display !== "none") this._container.style.display = "none";
    },
    updateSelectedEngineDisplay() {
      if (!this._currentSearchInfo || !this._engineSelect)
        return;
      // matchUrl results always carry an engine.
      let { engine } = this._currentSearchInfo, img = parseElement("<img>");
      setSearchEngineIcon(img, engine);
      let label = engine.name, nameSpan = parseElement(`<span>${escapeXmlAttribute(label)}</span>`);
      this._engineSelect.replaceChildren(img, nameSpan);
      this._engineSelect.setAttribute('aria-label', `Search engine: ${label}. Choose another engine`);
    },
    handleEnabledChange(pref) {
      if (pref.value)
        this._retryCount = 0, this.init();
      else
        this.destroy();
    },
    handleTabSelect() {
      this.cancelDrag();
      // A tab switch always closes the engine menu; _show positions the
      // selector (split/glance included) only when the new tab is a search.
      this.hideOptionsOnClickOutside();
      this.updateSwitcherVisibility();
      this.observeSelectedBrowser();
      // Glance animates its position; Zen 1.25 fires GlanceOpen when it settles
      // (handled below). The timer covers Zen versions without that event.
      if (this.isVisible() && gBrowser.selectedTab?.hasAttribute("zen-glance-tab"))
        this.schedulePosition();
    },
    onLocationChange(browser) {
      if (browser === gBrowser.selectedBrowser)
        this.updateSwitcherVisibility();
    },
    handleSplitOrGlance() {
      // Hidden: nothing to place. _show re-runs this when the selector appears.
      if (!this._container || !this.isVisible())
        return;
      // Stack and grid layouts can change both coordinates. Place the
      // button against the active page, regardless of the split arrangement.
      const inPane = window.gZenViewSplitter?.currentView >= 0
        || gBrowser.selectedTab?.hasAttribute("zen-glance-tab");
      if (!inPane) {
        if (this._container.classList.contains("in-split-view")) {
          this._container.classList.remove("in-split-view");
          this._container.style.removeProperty("--ses-pane-x");
          this._container.style.removeProperty("--ses-pane-width");
          this._pane = null;
          this.applyPosition();
        }
        return;
      }
      this._container.classList.add("in-split-view"), this.updatePosition();
    },
    observeSelectedBrowser() {
      try {
        this._resizeObserver?.disconnect();
      } catch {}
      let browser = typeof gBrowser < "u" ? gBrowser.selectedBrowser : null;
      if (!browser || !this._resizeObserver)
        return;
      try {
        this._resizeObserver.observe(browser);
      } catch (e) {
        PREFS2.debugError("Failed to observe selected browser for repositioning.", e);
      }
    },
    updatePosition() {
      let activeBrowser = gBrowser.selectedBrowser;
      if (!this._container || !this.isVisible()) return;
      if (!activeBrowser || !this._container.classList.contains("in-split-view")) {
        this._container.style.removeProperty("--ses-pane-x"), this._container.style.removeProperty("--ses-pane-width");
        return;
      }
      let rect = activeBrowser.getBoundingClientRect();
      if (!rect.width)
        return;
      this._pane = rect.height > 0 ? rect : null;
      this._container.style.setProperty("--ses-pane-x", `${rect.x}px`);
      this._container.style.setProperty("--ses-pane-width", `${rect.width}px`);
      this.applyPosition();
      if (this._engineOptions?.style.display === "block") this.positionOptions();
    },
    handleEngineClick(event, newEngine) {
      event.preventDefault(); event.stopPropagation();
      if (this._selectionFade || !this._currentSearchInfo?.term)
        return;
      let term = this._currentSearchInfo.term, submission = newEngine.getSubmission(term), newUrl = submission?.uri?.spec, where = null;
      if (!newUrl) return;
      const newTabGesture = event.button === 1 || (event.button === 0 && (event.ctrlKey || event.metaKey));
      if (newTabGesture && !Services.prefs.getBoolPref('extension.search-engine-select.open-in-new-tab',true)) return;
      if (!newTabGesture && engineKey(newEngine) === engineKey(this._currentSearchInfo?.engine) && newUrl === gBrowser.selectedBrowser.currentURI.spec) {
        this.closeAfterSelection(event.currentTarget); return;
      }
      if (newTabGesture)
        where = "background tab";
      // Zen only opens one Glance. Inside it, change the preview's search.
      else if (event.button === 0 && event.altKey && !gBrowser.selectedTab?.hasAttribute("zen-glance-tab"))
        where = "glance";
      else if (event.button === 0)
        where = "current tab";
      if (!where) {
        this.hideOptionsOnClickOutside();
        return;
      }
      this.closeAfterSelection(event.currentTarget);
      // The location change updates the label when the new search arrives.
      openLink(newUrl, where);
    },
    closeAfterSelection(option) {
      const menu = this._engineOptions;
      if (menu.contains(document.activeElement)) this._engineSelect.focus();
      if (menu.style.display !== 'block' || !menu.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        return this.hideOptionsOnClickOutside();

      const dy = menu.classList.contains('popup-above') ? 4 : -4;
      let fade;
      try {
        fade = menu.animate([
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: `translateY(${dy}px)` }
        ], { delay: 55, duration: 200, easing: 'ease-in-out', fill: 'both' });
      } catch {
        return this.hideOptionsOnClickOutside();
      }
      this._selectionFade = { fade, engine: this._currentSearchInfo.engine };
      this._engineSelect.setAttribute('aria-expanded', 'false');
      this._container.classList.remove('options-visible');
      option.classList.add('is-picked');
      menu.inert = true;
      fade.onfinish = fade.oncancel = () => {
        if (this._selectionFade?.fade === fade) this.hideOptionsOnClickOutside();
      };
    },
    positionOptions() {
      const rect = this._container.getBoundingClientRect();
      let above = rect.top - (this._pane?.top ?? 0);
      let below = (this._pane?.bottom ?? window.innerHeight) - rect.bottom;
      // A very short pane may not fit even two choices. Keep the list usable.
      if (Math.max(above, below) < 96) {
        above = rect.top;
        below = window.innerHeight - rect.bottom;
      }
      // The popup shares the selector's scale. Reserve its 8px margin and
      // a little clearance from the window edge, even at Large.
      const scale = rect.height / this._container.offsetHeight || 1;
      const available = Math.max(0, (Math.max(above, below) - 6) / scale - 8);
      this._engineOptions.style.maxHeight = `min(50vh, ${available}px)`;
      this._engineOptions.classList.toggle("popup-below", below > above);
      this._engineOptions.classList.toggle("popup-above", above >= below);
      // Avoid showing the tops of letters on the next row at first open.
      // Measure the actual rows because long engine names wrap. Leave a
      // scrolled list alone and never halve the list for one tall entry.
      const menu = this._engineOptions, height = menu.clientHeight;
      if (menu.scrollTop || height >= menu.scrollHeight || !menu.firstElementChild) return;
      const padding = menu.firstElementChild.offsetTop;
      let fit = 0;
      for (const row of menu.children) {
        const next = row.offsetTop + row.offsetHeight + padding;
        if (next > height) break;
        fit = next;
      }
      if (fit > height / 2) menu.style.maxHeight = (fit + menu.offsetHeight - height) + 'px';
    },
    toggleOptions(event) {
      event.stopPropagation();
      if (this._selectionFade) this.hideOptionsOnClickOutside();
      else if (this._engineOptions.style.display === "block") {
        this.hideOptionsOnClickOutside();
        return;
      }
      this._container.classList.add("options-visible");
      this._engineOptions.style.display = "block";
      this.positionOptions();
      this._engineSelect.setAttribute('aria-expanded', 'true');
    },
    hideOptionsOnClickOutside(event) {
      if (!this._engineOptions || !this._container) return;
      if (this._selectionFade) {
        // The click and focusout from the same press must not cut the fade short.
        if (event) return;
        const { fade, engine } = this._selectionFade;
        this._selectionFade = null;
        fade.cancel();
        this._engineOptions.inert = false;
        this._engineOptions.querySelector('.is-picked')?.classList.remove('is-picked');
        if (engine !== this._currentSearchInfo?.engine) this.updateSelectedEngineDisplay();
      }
      // Runs for every chrome click: skip the writes when the menu is closed.
      if (this._engineOptions.style.display !== "block" && !this._container.classList.contains("options-visible") && this._engineSelect?.getAttribute('aria-expanded') !== 'true') return;
      this._engineOptions.style.display = "none", this._container.classList.remove("options-visible");
      this._engineSelect?.setAttribute('aria-expanded', 'false');
    },
    async refreshEngines() {
      if (this._disposed) return;
      // Not running while enabled means startup failed: engines changing is a
      // sign the search service is ready, so start again (init is idempotent).
      if (!this._container) return PREFS2.enabled ? this.init() : undefined;
      const generation = this._generation;
      try {
        await this.buildEngineRegexCache(generation);
        if (generation !== this._generation || !this._container) return;
        await this.populateEngineList();
        this.updateSwitcherVisibility();
      } catch (error) { PREFS2.debugError('Engine refresh failed', error); }
    },
    // Apply the remembered vertical position, clamped to the same bounds a
    // drag allows in the current window. Needs layout, so only while visible.
    applyPosition() {
      const container = this._container;
      if (!container || !this.isVisible() || this._isDragging) return;
      let top = this._preferredTop;
      if (this._pane && top.endsWith('%')) {
        top = `${this._pane.top + this._pane.height * parseFloat(top) / 100}px`;
      }
      const px = /^(\d+(?:\.\d+)?)px$/.exec(top);
      if (px) {
        const {min, max} = this.topBounds();
        top = `${Math.min(Math.max(Number(px[1]), min), max)}px`;
      }
      if (container.style.top !== top) container.style.top = top;
    },
    // Limits for style.top that keep the whole selector 10px inside the window.
    // The stylesheet centres the selector on its top value (translateY(-50%))
    // and scales it, so measure that offset instead of assuming none.
    topBounds() {
      const container = this._container, rect = container.getBoundingClientRect();
      const height = rect.height || container.offsetHeight;
      const shift = rect.height ? rect.top - container.offsetTop : 0;
      const min = (this._pane?.top ?? 0) + 10 - shift;
      const bottom = this._pane?.bottom ?? window.innerHeight;
      return {min, max: Math.max(min, bottom - height - 10 - shift)};
    },
    createUI() {
      this._preferredTop = sanitizeTop(PREFS2.yCoor);
      let container = parseElement(`
      <div id="search-engine-switcher-container">
        <button type="button" id="ses-engine-select" aria-expanded="false" aria-controls="ses-engine-options" aria-label="Choose a search engine"></button>
        <div id="ses-drag-handle"></div>
        <div id="ses-engine-options"></div>
      </div>
    `);
      // Set as a property: the preference is never interpolated into markup.
      container.style.top = this._preferredTop;
      this._container = container, this._engineSelect = container.querySelector("#ses-engine-select"), this._dragHandle = container.querySelector("#ses-drag-handle"), this._engineOptions = container.querySelector("#ses-engine-options"), document.documentElement.append(this._container);
      container.addEventListener('focusout', event => {
        if (!container.contains(event.relatedTarget)) this.hideOptionsOnClickOutside(event);
      });
      container.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || this._engineOptions.style.display !== 'block') return;
        event.preventDefault(); event.stopPropagation();
        this.hideOptionsOnClickOutside(); this._engineSelect.focus();
      });
    },
    async populateEngineList() {
      const options = this._engineOptions, generation = this._generation, revision = this._engineRevision;
      const engines = await allSearchEngines();
      if (generation !== this._generation || revision !== this._engineRevision || options !== this._engineOptions || !options) return;
      options.replaceChildren();
      const settings = readEngineSettings().settings;
      const hidden = new Set([...settings.hidden,...settings.removed]);
      engines.filter(engine => !hidden.has(engineKey(engine))).forEach((engine) => {
        let option = parseElement(`
        <button type="button" class="ses-engine-option" title="Search with ${escapeXmlAttribute(engine.name)}">
          <span>${escapeXmlAttribute(engine.name)}</span>
        </button>
      `), img = parseElement("<img>");
        setSearchEngineIcon(img, engine), option.prepend(img), option.addEventListener("mousedown", (e) => this.handleEngineClick(e, engine)), this._engineOptions.append(option);
        option.addEventListener('click', event => {
          if (event.detail === 0) this.handleEngineClick(event, engine);
        });
        option.addEventListener('auxclick', event => { if (event.button === 1) event.preventDefault(); });
      });
    },
    startDrag(e) {
      if (e.button !== 0)
        return;
      this.hideOptionsOnClickOutside();
      e.preventDefault(), this._isDragging = !0, this._dragMoved = !1, this._container.classList.add("is-dragging"), this._dragHandle.style.cursor = "grabbing", this._startY = e.clientY, this._initialTop = this._container.offsetTop, document.addEventListener("mousemove", this._boundListeners.doDrag), document.addEventListener("mouseup", this._boundListeners.stopDrag);
    },
    doDrag(e) {
      if (!this._isDragging)
        return;
      e.preventDefault();
      const {min, max} = this.topBounds();
      if (e.clientY !== this._startY) this._dragMoved = !0;
      let newTop = this._initialTop + (e.clientY - this._startY);
      newTop = Math.max(min, Math.min(newTop, max)), this._container.style.top = `${newTop}px`;
    },
    cancelDrag() {
      // A lost mouseup must not leave the selector over the old page or
      // save an unfinished drag as the user's preferred position.
      if (!this._isDragging) return;
      this._dragMoved = false;
      this.stopDrag();
      this.applyPosition();
    },
    stopDrag() {
      if (!this._isDragging)
        return;
      this._isDragging = !1, this._container.classList.remove("is-dragging"), this._dragHandle.style.cursor = "grab";
      // A press on the handle without moving it is not a drag: it must not save
      // the height the selector was moved to for a short window.
      if (this._dragMoved) {
        this._preferredTop = this._container.style.top;
        // A drag is always remembered, also after a restart (1.3.9 retired the
        // Remember Where I Drag It setting; an old saved Off value is ignored).
        PREFS2.yCoor = this._container.style.top;
      }
      document.removeEventListener("mousemove", this._boundListeners.doDrag), document.removeEventListener("mouseup", this._boundListeners.stopDrag);
    },
    attachEventListeners() {
      this._boundListeners.cancelDrag = this.cancelDrag.bind(this);
      window.addEventListener("blur", this._boundListeners.cancelDrag);
      this._progressListener = {
        onLocationChange: this.onLocationChange.bind(this),
        QueryInterface: ChromeUtils.generateQI([
          "nsIWebProgressListener",
          "nsISupportsWeakReference"
        ])
      }, this._boundListeners.handleTabSelect = this.handleTabSelect.bind(this), this._boundListeners.toggleOptions = this.toggleOptions.bind(this), this._boundListeners.hideOptionsOnClickOutside = this.hideOptionsOnClickOutside.bind(this), this._boundListeners.startDrag = this.startDrag.bind(this), this._boundListeners.doDrag = this.doDrag.bind(this), this._boundListeners.stopDrag = this.stopDrag.bind(this), this._boundListeners.onSplitViewActivated = this.handleSplitOrGlance.bind(this), this._boundListeners.onSplitViewDeactivated = this.handleSplitOrGlance.bind(this), this._boundListeners.onCompactModeToggled = this.updatePosition.bind(this), this._boundListeners.onGlanceOpen = this.handleSplitOrGlance.bind(this), this._boundListeners.onResize = () => {
        if (this._container?.classList.contains("in-split-view")) this.updatePosition();
        else {
          this.applyPosition();
          if (this._engineOptions?.style.display === "block") this.positionOptions();
        }
      }, this._boundListeners.onTabClose = () => {
        this.updatePosition(), this.schedulePosition();
      };
      // Expanding Glance resizes the browser but need not select another tab.
      this._resizeObserver = new ResizeObserver(() => this.handleSplitOrGlance());
      this.observeSelectedBrowser(), gBrowser.tabContainer.addEventListener("TabSelect", this._boundListeners.handleTabSelect), gBrowser.addTabsProgressListener(this._progressListener), this._engineSelect.addEventListener("click", this._boundListeners.toggleOptions), document.addEventListener("click", this._boundListeners.hideOptionsOnClickOutside), this._dragHandle.addEventListener("mousedown", this._boundListeners.startDrag), gBrowser.tabContainer.addEventListener("TabClose", this._boundListeners.onTabClose), window.addEventListener("ZenViewSplitter:SplitViewActivated", this._boundListeners.onSplitViewActivated), window.addEventListener("ZenViewSplitter:SplitViewDeactivated", this._boundListeners.onSplitViewDeactivated), window.addEventListener("ZenCompactMode:Toggled", this._boundListeners.onCompactModeToggled), window.addEventListener("GlanceOpen", this._boundListeners.onGlanceOpen), window.addEventListener("resize", this._boundListeners.onResize);
    },
    removeEventListeners() {
      window.removeEventListener("blur", this._boundListeners.cancelDrag);
      if (gBrowser.tabContainer.removeEventListener("TabSelect", this._boundListeners.handleTabSelect), this._progressListener)
        gBrowser.removeTabsProgressListener(this._progressListener), this._progressListener = null;
      this._engineSelect?.removeEventListener("click", this._boundListeners.toggleOptions), document.removeEventListener("click", this._boundListeners.hideOptionsOnClickOutside), this._dragHandle?.removeEventListener("mousedown", this._boundListeners.startDrag), document.removeEventListener("mousemove", this._boundListeners.doDrag), document.removeEventListener("mouseup", this._boundListeners.stopDrag), gBrowser.tabContainer.removeEventListener("TabClose", this._boundListeners.onTabClose), window.removeEventListener("ZenViewSplitter:SplitViewActivated", this._boundListeners.onSplitViewActivated), window.removeEventListener("ZenViewSplitter:SplitViewDeactivated", this._boundListeners.onSplitViewDeactivated), window.removeEventListener("ZenCompactMode:Toggled", this._boundListeners.onCompactModeToggled), window.removeEventListener("GlanceOpen", this._boundListeners.onGlanceOpen), window.removeEventListener("resize", this._boundListeners.onResize);
      try {
        this._resizeObserver?.disconnect();
      } catch {}
      this._resizeObserver = null, this._boundListeners = {};
    }
  };
  const removers = [];
  // 1.3.6 colours and sizes, settled before Sine's settings page can draw the menus.
  // Sine writes preferences.json's default ("auto") only where the colour has no
  // stored value, which is also true of an earlier install that never opened the
  // settings. Every release since upstream 1.1.2 stored y-coor on its first start
  // (Sine never writes it), so a stored y-coor means an earlier install: it keeps Dark. The
  // style sheet shows Automatic only after this check has run (theme-checked).
  // Earlier "None" choices stored "", which Sine leaves unset and shows as the
  // first item; they become what the selector actually showed, Normal and Dark.
  (function settleAppearancePrefs() {
    try {
      const prefs = Services.prefs, root = 'extension.search-engine-select.';
      const stored = name => prefs.getPrefType(root + name) === prefs.PREF_STRING ? prefs.getStringPref(root + name) : null;
      if (stored('size') === '') prefs.setStringPref(root + 'size', 'normal');
      if (stored('theme') === '') prefs.setStringPref(root + 'theme', 'dark');
      if (prefs.getBoolPref(root + 'theme-checked', false)) return;
      const theme = stored('theme');
      if (prefs.getPrefType(root + 'y-coor') !== 0) {
        if (theme === null || theme === 'auto') prefs.setStringPref(root + 'theme', 'dark');
      } else if (theme === null) prefs.setStringPref(root + 'theme', 'auto');
      prefs.setBoolPref(root + 'theme-checked', true);
    } catch {}
  })();
  const isSettingsPage = /^about:(preferences|settings)(?:[?#]|$)/.test(window.location.href);
  // Legacy releases had no registered owner to unload. Reclaim only this mod's
  // exact root ID: sweep the whole document once, then watch only direct
  // children of <html>, where every release (upstream included) appends its
  // root. A subtree observer would see all chrome DOM churn.
  let rootObserver;
  if (!isSettingsPage) {
    const rootId = 'search-engine-switcher-container';
    const isOrphan = node => node.id === rootId && node !== SearchEngineSwitcher._container;
    for (const root of document.querySelectorAll(`#${rootId}`)) {
      if (isOrphan(root)) root.remove();
    }
    rootObserver = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && isOrphan(node)) node.remove();
      }
    });
    rootObserver.observe(document.documentElement, {childList: true});
  }
  let settingsBridge;
  const owner = { unload() {
    if (SearchEngineSwitcher._disposed) return;
    SearchEngineSwitcher._disposed = true;
    rootObserver?.disconnect();
    window.removeEventListener('load', init);
    window.removeEventListener('unload', owner.unload);
    if (isSettingsPage) settingsBridge?.destroy();
    else SearchEngineSwitcher.destroy();
    for (const remove of removers.splice(0)) remove();
    if (window[ownerKey] === owner) delete window[ownerKey];
  } };
  window[ownerKey] = owner;
  if (typeof window.addUnloadListener === 'function') window.addUnloadListener(owner.unload);
  window.addEventListener('unload', owner.unload, { once: true });
  function init() {
    if (SearchEngineSwitcher._disposed) return;
    if (isSettingsPage) { settingsBridge = mountSineSettings(); return; }
    let handleEnabledChange = (pref) => {
      SearchEngineSwitcher.handleEnabledChange(pref);
    };
    if (PREFS2.setInitialPrefs(), PREFS2.enabled)
      SearchEngineSwitcher.init();
    removers.push(addPrefListener(PREFS2.ENABLED, handleEnabledChange));
    removers.push(addPrefListener(ENGINE_SETTINGS_PREF, () => SearchEngineSwitcher.refreshEngines()));
    const engineObserver = { observe() { SearchEngineSwitcher.refreshEngines(); } };
    Services.obs.addObserver(engineObserver, 'browser-search-engine-modified');
    removers.push(() => Services.obs.removeObserver(engineObserver, 'browser-search-engine-modified'));
  }
  startupFinish(init);
})();
