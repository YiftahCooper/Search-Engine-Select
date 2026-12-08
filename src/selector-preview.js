// A live preview of the selector, shown in the settings above Selector Size. It
// is drawn by the selector's own style rules (style.css gives .ses-preview-* the
// rules of the real selector's parts), so Selector Size and Selector Colours
// change it exactly as they change the real one, at once. Two copies: at rest,
// and as when you point at it. Automatic colours use the colour scheme the
// browser window gives the real selector (Zen's own Light or Dark setting wins
// over the system's), read from that window.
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
  const caption = make('p', 'ses-preview-caption', 'Preview at real size, at the edge of a search page: at rest, and when you point at it.');
  const pages = make('div', 'ses-preview-pages');
  const engines = ['', ' options-visible'].map(state => {
    const page = make('div', 'ses-preview-page');
    const selector = make('div', 'ses-preview-selector' + state);
    const engine = make('button', 'ses-preview-engine'); engine.type = 'button'; engine.tabIndex = -1;
    selector.append(engine, make('div', 'ses-preview-handle'));
    page.append(selector); pages.append(page);
    return engine;
  });
  element.append(caption, pages);
  let revision = 0, disposed = false, active = false, engine = null, images = [], iconState = 'none';

  // The scheme the real selector's Automatic colours use. The selector sits on
  // the browser window's root element, so its colour scheme is the root's: a
  // fixed one when Zen forces Light or Dark (zen.view.window.scheme), otherwise
  // the window's preferred scheme.
  function updateScheme() {
    if (disposed) return;
    let dark;
    let browser = null;
    try { browser = Services.wm.getMostRecentWindow('navigator:browser'); } catch {}
    try {
      const fixed = browser?.getComputedStyle(browser.document.documentElement).colorScheme.trim().split(/\s+/);
      if (fixed?.length === 1 && ['light', 'dark'].includes(fixed[0])) dark = fixed[0] === 'dark';
    } catch {}
    for (const source of [browser, window]) {
      if (typeof dark === 'boolean') break;
      try { dark = source?.matchMedia('(prefers-color-scheme: dark)').matches; } catch {}
    }
    if (typeof dark === 'boolean') element.style.colorScheme = dark ? 'dark' : 'light';
    else element.style.removeProperty('color-scheme');
  }
  // Pref observers run before the browser window restyles; read it afterwards.
  let schemeTimer = null;
  const laterScheme = () => {
    if (disposed) return;
    clearTimeout(schemeTimer);
    schemeTimer = setTimeout(updateScheme, 50);
  };

  // The engine icon loads only while the preview can be seen (settings open, the
  // selector on), once, into the first image; the second copies what it shows.
  function drawIcon() {
    if (disposed || !active || iconState !== 'none' || images.length !== 2 || !images[0].isConnected) return;
    const [first, second] = images;
    iconState = 'loading';
    first.addEventListener('load', () => {
      if (images[0] !== first) return;
      iconState = 'done';
      second.src = first.currentSrc || first.src;
    });
    if (engine) setSearchEngineIcon(first, engine); else first.src = genericSearchIcon;
  }
  // New, empty images. An unfinished icon stops when its image is replaced: the
  // icon fallbacks stop for an image no longer on the page.
  function setImages() {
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

  const prefObserver = { observe: laterScheme };
  const WATCHED = ['ui.systemUsesDarkTheme', 'browser.theme.', 'zen.theme.', 'zen.view.window.scheme', 'layout.css.prefers-color-scheme.'];
  for (const name of WATCHED) Services.prefs.addObserver(name, prefObserver);
  window.addEventListener('focus', updateScheme);
  document.addEventListener('visibilitychange', updateScheme);
  setImages();
  updateScheme();
  updateEngine();
  return {
    element,
    refresh() { updateScheme(); updateEngine(); },
    // Seen on the page: the settings open and the selector on.
    setActive(on) {
      if (disposed || active === !!on) return;
      active = !!on;
      if (active) { updateScheme(); drawIcon(); }
      else if (iconState === 'loading') setImages();
    },
    destroy() {
      if (disposed) return;
      disposed = true; ++revision; clearTimeout(schemeTimer);
      for (const name of WATCHED) Services.prefs.removeObserver(name, prefObserver);
      window.removeEventListener('focus', updateScheme);
      document.removeEventListener('visibilitychange', updateScheme);
      element.remove();
    },
  };
}
