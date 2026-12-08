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
  const caption = make('p', 'ses-preview-caption', 'Preview at real size, at the edge of a search page: at rest, and when you point at it.');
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
