// A live preview of the selector, shown in the settings above Selector Size. It
// is drawn by the selector's own style rules (style.css gives .ses-preview-* the
// rules of the real selector's parts), so Selector Size and Selector Colours
// change it exactly as they change the real one, at once. Two copies: at rest,
// and as when you point at it. Automatic colours follow the browser window's
// light or dark mode, read from that window, as the real selector does.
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
  let revision = 0, disposed = false;

  // The scheme the real selector's Automatic colours use: the browser window's.
  function updateScheme() {
    if (disposed) return;
    let dark;
    for (const source of [() => Services.wm.getMostRecentWindow('navigator:browser'), () => window]) {
      try { dark = source()?.matchMedia('(prefers-color-scheme: dark)').matches; } catch {}
      if (typeof dark === 'boolean') break;
    }
    if (typeof dark === 'boolean') element.style.colorScheme = dark ? 'dark' : 'light';
    else element.style.removeProperty('color-scheme');
  }

  // Your default engine (Zen's address bar one) when the selector offers it,
  // otherwise the first engine in the selector's list.
  async function updateEngine() {
    const mine = ++revision;
    let engine = null;
    try {
      const settings = readEngineSettings().settings, hidden = new Set([...settings.hidden, ...settings.removed]);
      const visible = (await allSearchEngines()).filter(item => !hidden.has(engineKey(item)));
      let fallback = null;
      try { fallback = await (await getSearchService()).getDefault(); } catch {}
      engine = visible.find(item => fallback && engineKey(item) === engineKey(fallback)) ?? visible[0] ?? null;
    } catch {}
    if (disposed || mine !== revision) return;
    for (const holder of engines) {
      const img = make('img');
      holder.replaceChildren(img, make('span', '', engine?.name || 'Search'));
      if (engine) setSearchEngineIcon(img, engine); else img.src = genericSearchIcon;
    }
  }

  const prefObserver = { observe: updateScheme };
  const WATCHED = ['ui.systemUsesDarkTheme', 'browser.theme.', 'zen.theme.'];
  for (const name of WATCHED) Services.prefs.addObserver(name, prefObserver);
  window.addEventListener('focus', updateScheme);
  document.addEventListener('visibilitychange', updateScheme);
  updateScheme();
  updateEngine();
  return {
    element,
    refresh() { updateScheme(); updateEngine(); },
    destroy() {
      if (disposed) return;
      disposed = true; ++revision;
      for (const name of WATCHED) Services.prefs.removeObserver(name, prefObserver);
      window.removeEventListener('focus', updateScheme);
      document.removeEventListener('visibilitychange', updateScheme);
      element.remove();
    },
  };
}
