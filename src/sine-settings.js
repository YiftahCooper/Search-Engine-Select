// Mount dynamic engine controls in Sine's existing Configure dialog.
function mountSineSettings() {
  let controls, container, dialog, configureButton, disposed = false;
  // Sine checks a row's condition before the row is on the page, so on opening it
  // shows these rows even when the selector is off. Apply the condition here too
  // (Sine's own observer does the same after a change).
  const ENABLED = 'extension.search-engine-select.enabled';
  const DEPENDENT = ['size', 'theme', 'remember-position', 'open-in-new-tab'].map(n => '#extension-search-engine-select-' + n);
  function syncRows() {
    const on = Services.prefs.getBoolPref(ENABLED, false);
    for (const id of DEPENDENT) { const row = container?.querySelector(id); if (row) row.style.display = on ? 'flex' : 'none'; }
  }
  const enabledObserver = {observe: syncRows};
  const style = document.createElementNS('http://www.w3.org/1999/xhtml', 'link');
  style.rel = 'stylesheet'; style.href = 'chrome://sine/content/search-engine-select/style.css';
  document.documentElement.append(style);
  const reset = () => controls?.reset();
  function unmount() {
    dialog?.removeEventListener('close', reset);
    configureButton?.removeEventListener('click', reset);
    controls?.destroy(); controls = container = dialog = configureButton = null;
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
    dialog = container.closest('dialog'); dialog?.addEventListener('close', reset);
    configureButton = container.closest('[mod-id]')?.querySelector('.sineItemConfigureButton');
    configureButton?.addEventListener('click', reset);
    syncRows();
  }
  const observer = new MutationObserver(mount);
  observer.observe(document.documentElement, {childList: true, subtree: true});
  const engineObserver = {observe() { controls?.refresh(); }};
  Services.obs.addObserver(engineObserver, 'browser-search-engine-modified');
  Services.prefs.addObserver(ENABLED, enabledObserver);
  mount();
  return {destroy() {
    if (disposed) return; disposed = true; observer.disconnect();
    Services.obs.removeObserver(engineObserver, 'browser-search-engine-modified');
    Services.prefs.removeObserver(ENABLED, enabledObserver);
    unmount(); style.remove();
  }};
}
