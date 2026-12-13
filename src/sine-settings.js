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
