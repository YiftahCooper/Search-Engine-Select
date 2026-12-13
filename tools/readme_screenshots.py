"""Capture the pictures used in README.md.

Runs a disposable Zen with only this mod on a private, invisible Xvfb screen, using
zenshot.py and zenprobe.py from the Zen-Mods repository (development/tools/).
A local test server provides a fictional search engine ("Example Search") and its
results page, so no real search or browsing appears in the pictures. Writes the
pictures to screenshots/. Never touches any other Zen profile.

Needs Python with numpy. Run (WSL):

    ZENSHOT_TOOLS=<Zen-Mods>/development/tools \
        python3 tools/readme_screenshots.py [shot ...] [--full]

With no shot names it captures all of them. "menu" checks that clicking the
resting button still works after hover expands it and that the list fits the window.
"panes" checks the button and menu on each page of a split view. "rtl" starts
the disposable browser with a right-to-left layout and checks both sidebar
positions, with and without compact mode. Run it before "panes" to check both.
"editor" and "preview" are checks: they
print PASS or FAIL for the engine editor's icon preview and for the settings' live
selector preview against the real selector (with SES_COMPARE_OUT=<folder>, "preview"
also writes side-by-side pictures there; with SES_REAL_ICON=Google, or Bing or
DuckDuckGo, the test engine wears that engine's real icon from Zen, so both show it). --full also saves each uncropped
screen to .backup-scratch/shots/. ZENSHOT_DISPLAY picks the private screen
(default 127.0.0.1:95).
"""
import html, http.server, os, socketserver, struct, sys, threading, time, urllib.parse, zlib
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
TOOLS = Path(os.environ.get('ZENSHOT_TOOLS', REPO.parent / 'Zen-Mods' / 'development' / 'tools'))
sys.path.insert(0, str(TOOLS))
from zenshot import Screen, _png  # noqa: E402

OUT = REPO / 'screenshots'
SCRATCH = REPO / '.backup-scratch' / 'shots'
RESULTS = [('Hedgehog care basics', 'hedgehog-club.example/care',
            'Feeding, housing and handling tips for a pet hedgehog, from first week to old age.'),
           ('How hedgehogs hibernate', 'nature-notes.example/hibernation',
            'Why hedgehogs sleep through winter, and how to help the ones in your garden.'),
           ('Hedgehog houses you can build', 'garden-diy.example/hedgehog-house',
            'A weekend project with untreated wood, a tunnel entrance and dry leaves.'),
           ('Ten facts about hedgehogs', 'wild-facts.example/hedgehogs',
            'They have about 5,000 spines, and each spine lasts about a year.')]
ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="4" fill="#de5833"/><circle cx="7" cy="7" r="3.2" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M9.4 9.4l3 3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>'


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == '/favicon.ico':
            body, ctype = ICON.encode(), 'image/svg+xml'
        elif u.path == '/search':
            term = html.escape(urllib.parse.parse_qs(u.query).get('q', [''])[0])
            rows = ''.join(f'<div class=r><div class=u>{url}</div><a href="#">{t}</a><p>{d}</p></div>' for t, url, d in RESULTS)
            body = f'''<!doctype html><meta charset=utf-8><title>{term} - Example Search</title>
<link rel="icon" href="/favicon.ico"><style>body{{font:15px "Segoe UI",system-ui,sans-serif;margin:0;color:#202124;background:#fff}}
header{{display:flex;align-items:center;gap:18px;padding:20px 32px;border-bottom:1px solid #e6e6e6}}
.logo{{font-weight:700;font-size:20px;color:#de5833}} .box{{flex:0 1 560px;border:1px solid #dcdcdc;border-radius:22px;padding:9px 16px}}
main{{padding:12px 32px 0 150px;max-width:640px}} .r{{margin:22px 0}} .u{{font-size:13px;color:#5f6368}}
.r a{{font-size:19px;color:#1a0dab;text-decoration:none}} .r p{{margin:4px 0;color:#4d5156;line-height:1.5}}</style>
<header><span class=logo>Example Search</span><div class=box>{term}</div></header><main>{rows}</main>'''.encode()
            ctype = 'text/html; charset=utf-8'
        else:
            self.send_response(404)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.end_headers()
        self.wfile.write(body)


PREFS = {
    'ui.systemUsesDarkTheme': 0, 'layout.css.prefers-color-scheme.content-override': 1,
    'browser.theme.content-theme': 1, 'browser.theme.toolbar-theme': 1,
    'sine.is-cosine': False, 'browser.chrome.toolbar_tips': False, 'browser.tabs.warnOnClose': False,
    # The default for new installs (Sine writes it when its settings page lists the mod).
    'extension.search-engine-select.theme': 'auto',
}

WRAP = ('const args = arguments; return (async (arguments) => {'
        'const sleep = ms => new Promise(r => setTimeout(r, ms));'
        'const until = async (f, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await f(); if (v) return v; await sleep(100); } return false; };'
        'const SP = Services.scriptSecurityManager.getSystemPrincipal();'
        'const C = () => document.getElementById("search-engine-switcher-container");'
        'const rect = el => { const r = el.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; };'
        '%s })(args);')

SETUP = r'''
  const ss = (await ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs')).SearchService;
  await ss.init();
  if (!(await ss.getVisibleEngines()).some(e => e.name === 'Example Search'))
    await ss.addUserEngine({name: 'Example Search', url: arguments[0] + '/search?q={searchTerms}', alias: ''});
  await sleep(1500);
  document.querySelectorAll('zen-sidebar-notification').forEach(n => n.remove());
  const t = gBrowser.addTab(arguments[0] + '/search?q=hedgehog%20care', {triggeringPrincipal: SP});
  gBrowser.selectedTab = t;
  await until(() => !t.hasAttribute('busy') && C()?.style.display === 'flex');
  for (const other of [...gBrowser.tabs]) if (other !== t && other.linkedBrowser) gBrowser.removeTab(other);
  await sleep(1000);
  return [C()?.style.display, (await ss.getVisibleEngines()).map(e => e.name)];
'''

ZEN = []
BASE = []


def pointer(*steps):
    ZEN[0].m.command('Marionette:SetContext', {'value': 'chrome'})
    ZEN[0].m.command('WebDriver:PerformActions', {'actions': [
        {'type': 'pointer', 'id': 'mouse', 'parameters': {'pointerType': 'mouse'}, 'actions': list(steps)}]})


def move(x, y):
    return {'type': 'pointerMove', 'x': int(x), 'y': int(y), 'duration': 0}


def click(x, y):
    pointer(move(x, y), {'type': 'pointerDown', 'button': 0}, {'type': 'pointerUp', 'button': 0})


def away():
    """Pointer off the selector, and no keyboard focus in it (focus keeps it open)."""
    pointer(move(400, 700))
    ZEN[0].m.chrome('document.activeElement?.blur(); gBrowser.selectedBrowser.focus();')


def grab(s, name, crop, full=False):
    if full:
        s.grab(SCRATCH / f'{Path(name).stem}-full.png')
    w, h = s.grab(OUT / name, crop=crop)
    print(f'{name} {w}x{h}', flush=True)


def selector_centre(js):
    r = js('return rect(C());')
    return r['x'] + r['w'] / 2, r['y'] + r['h'] / 2


def close_list(js):
    js('if (document.getElementById("ses-engine-options").style.display === "block") document.getElementById("ses-engine-select").click(); await sleep(300); return 1;')


def menu(s, js, full):
    """Click where the resting icon was, after the hover transition finishes."""
    for size in ['small', 'normal', 'large']:
        away()
        r = js('Services.prefs.setStringPref("extension.search-engine-select.size", arguments[0]);'
               'await sleep(450); return rect(document.getElementById("ses-engine-select"));', size)
        x, y = r['x'] + r['w'] / 2, r['y'] + r['h'] / 2
        pointer(move(x, y))
        time.sleep(.45)
        click(x, y)
        opened = js('await sleep(250); const r = rect(document.getElementById("ses-engine-options"));'
                    'return r.h > 0 && r.y >= 0 && r.y + r.h <= window.innerHeight;')
        if not opened:
            raise AssertionError(f'{size}: click missed or menu extended outside the window')
        grip = js('return rect(document.getElementById("ses-drag-handle"));')
        gx, gy = grip['x'] + grip['w'] / 2, grip['y'] + grip['h'] / 2
        pointer(move(gx, gy), {'type': 'pointerDown', 'button': 0}, move(gx, gy - 30))
        try:
            closed = js('return document.getElementById("ses-engine-select").getAttribute("aria-expanded") === "false"'
                        ' && !rect(document.getElementById("ses-engine-options")).h;')
            if not closed:
                raise AssertionError(f'{size}: list stayed open during drag')
        finally:
            pointer(move(gx, gy), {'type': 'pointerUp', 'button': 0})
        print(f'PASS {size} selector click, menu bounds and drag', flush=True)
    away()
    js('Services.prefs.clearUserPref("extension.search-engine-select.size"); return 1;')


def rtl(s, js, full):
    """Follow the physical sidebar position, including when compact mode floats it."""
    for compact in (False, True):
        for right in (False, True):
            away()
            js("""
              Services.prefs.setBoolPref('zen.tabs.vertical.right-side', arguments[0]);
              gZenCompactModeManager.preference = arguments[1];
              await sleep(900);
            """, right, compact)
            click(*selector_centre(js))
            ok = js("""
              await sleep(350);
              const root = document.documentElement;
              const bar = rect(document.getElementById('navigator-toolbox'));
              const left = r => r.x + r.w / 2 < window.innerWidth / 2;
              const list = rect(document.getElementById('ses-engine-options'));
              return getComputedStyle(root).direction === 'rtl'
                && (root.getAttribute('zen-compact-mode') === 'true') === arguments[0]
                && list.h > 0 && left(rect(C())) !== left(bar) && left(list) !== left(bar);
            """, compact)
            if not ok:
                raise AssertionError(f'RTL sidebar overlap or menu click missed, right={right} compact={compact}')
            close_list(js)
    js('gZenCompactModeManager.preference = false; await sleep(750);')
    print('PASS RTL on both sides, normal and compact', flush=True)


def panes(s, js, full):
    """Click the selector on every page of a split, including the top of a stack."""
    for layout, count in [('hsep', 2), ('vsep', 2), ('grid', 3)]:
        js("""
          const [base, layout, count] = arguments;
          const tabs = Array.from({length: count}, (_, i) =>
            gBrowser.addTab(base + '/search?q=' + layout + i, {triggeringPrincipal: SP}));
          window.__sesPanes = tabs;
          gBrowser.selectedTab = tabs[0];
          await until(() => tabs.every(t => !t.hasAttribute('busy')));
          gZenViewSplitter.splitTabs(tabs, layout);
          await sleep(900);
        """, BASE[0], layout, count)
        for i in range(count):
            away()
            js('gBrowser.selectedTab = window.__sesPanes[arguments[0]]; await sleep(600);', i)
            click(*selector_centre(js))
            fits = js("""
              await sleep(350);
              const page = rect(gBrowser.selectedBrowser);
              const inside = r => r.w > 0 && r.h > 0 && r.x >= page.x - 1 && r.y >= page.y - 1
                && r.x + r.w <= page.x + page.w + 1 && r.y + r.h <= page.y + page.h + 1;
              return gZenViewSplitter.currentView >= 0 && inside(rect(C()))
                && inside(rect(document.getElementById('ses-engine-options')));
            """)
            if not fits:
                raise AssertionError(f'{layout} page {i + 1}: button or menu outside active page')
            close_list(js)
        print(f'PASS {layout} button and list in {count} panes', flush=True)
    js('delete window.__sesPanes;')


def hero(s, js, full):
    """The engine list open on a results page."""
    close_list(js)
    js('Services.prefs.clearUserPref("extension.search-engine-select.y-coor"); Services.prefs.setBoolPref("extension.search-engine-select.enabled", false);'
       'Services.prefs.setBoolPref("extension.search-engine-select.enabled", true); await until(() => C()?.style.display === "flex"); await sleep(800); return 1;')
    x, y = selector_centre(js)
    click(x - 10, y)
    js('await sleep(700); return 1;')
    pointer(move(x - 60, y))
    js('await sleep(500); return 1;')
    page = js('return rect(gBrowser.selectedBrowser);')
    grab(s, 'hero.png', (page['x'] - 6, 0, 1280 - page['x'] + 6, y + 44), full)
    close_list(js)
    away()


def at_rest(s, js, full):
    """Left: resting at the window edge. Right: the pointer over it."""
    close_list(js)
    away()
    js('await sleep(600); return 1;')
    x, y = selector_centre(js)
    crop = (1280 - 300, y - 60, 300, 120)
    a, b = SCRATCH / 'rest.png', SCRATCH / 'hover.png'
    s.grab(a, crop=crop)
    pointer(move(x, y))
    js('await sleep(700); return 1;')
    s.grab(b, crop=crop)
    if full:
        s.grab(SCRATCH / 'hover-full.png')
    away()
    side_by_side([a, b], OUT / 'at-rest-and-hover.png')


def themes(s, js, full):
    """The three fixed colour choices (Automatic uses Light or Dark), pointer over the selector."""
    paths = []
    for theme in ['dark', 'light', 'amoled']:
        js(f'Services.prefs.setStringPref("extension.search-engine-select.theme", "{theme}"); await sleep(500); return 1;')
        x, y = selector_centre(js)
        pointer(move(x, y))
        js('await sleep(700); return 1;')
        p = SCRATCH / f'theme-{theme}.png'
        s.grab(p, crop=(1280 - 250, y - 40, 250, 80))
        if full:
            s.grab(SCRATCH / f'theme-{theme}-full.png')
        paths.append(p)
        away()
    js('Services.prefs.setStringPref("extension.search-engine-select.theme", "auto"); await sleep(300); return 1;')
    side_by_side(paths, OUT / 'themes.png')


OPEN_SETTINGS = r'''
  const tab = gBrowser.addTab('about:preferences#sineMods', {triggeringPrincipal: SP});
  gBrowser.selectedTab = tab;
  const doc = () => tab.linkedBrowser.contentDocument;
  await until(() => doc()?.querySelector('.sineItem .sineItemConfigureButton'), 15000); await sleep(1000);
  doc().defaultView.gotoPref('paneSineMods'); await sleep(1500);
  const item = [...doc().querySelectorAll('.sineItem')].find(i => i.textContent.includes('Search Engine Select'));
  item.querySelector('.sineItemConfigureButton').click(); await sleep(1500);
  window.__sesShotTab = tab;
  return 1;
'''


def dialog_rect(js, part):
    return js(r'''const doc = window.__sesShotTab.linkedBrowser.contentDocument, cw = doc.defaultView;
      const d = [...doc.querySelectorAll('.sineItem dialog')].find(d => d.open);
      const sx = cw.mozInnerScreenX - window.mozInnerScreenX, sy = cw.mozInnerScreenY - window.mozInnerScreenY;
      const box = d.getBoundingClientRect();
      if (arguments[0] === 'top') { d.scrollTop = 0; await sleep(300); }
      else {
        const row = [...d.querySelectorAll('.ses-manager-row')].find(r => r.textContent.includes('YouTube'));
        [...row.querySelectorAll('button')].find(b => b.textContent === 'Edit').click();
        await sleep(600);
        d.scrollTop = d.scrollHeight;
        await sleep(400);
      }
      await sleep(400);
      const f = arguments[0] === 'top' ? null : d.querySelector('#ses-engine-manager form').getBoundingClientRect();
      // The list's end, or the last engine row that is fully on screen (never crop through a row).
      const limit = Math.min(box.bottom, cw.innerHeight) - 2;
      const list = d.querySelector('#ses-engine-manager .ses-manager-list').getBoundingClientRect();
      const rows = [...d.querySelectorAll('#ses-engine-manager .ses-manager-row')].map(r => r.getBoundingClientRect().bottom);
      // (The caller adds a 12px margin below; at a row, end at the row.)
      const end = list.bottom <= limit ? list.bottom : Math.max(...rows.filter(b => b <= limit - 12)) - 12;
      return {x: sx + box.left, y: sy + box.top, w: box.width, h: box.height, fy: f && sy + f.top, fb: f && sy + f.bottom,
              lb: sy + end};''', part)


def settings(s, js, full):
    js(OPEN_SETTINGS)
    if not js("""const d = window.__sesShotTab.linkedBrowser.contentDocument.querySelector('dialog[open]');
      const rows = [...d.querySelectorAll('.ses-manager-list .ses-manager-row')];
      return d.getBoundingClientRect().width <= 728 && d.scrollWidth <= d.clientWidth + 1 &&
        rows.length > 0 && await until(() => rows.every(row => row.querySelector('img')?.naturalWidth > 0));"""):
        raise AssertionError('Settings too wide or missing engine icons before Edit')
    r = dialog_rect(js, 'top')
    grab(s, 'settings.png', (r['x'] + 4, r['y'] + 4, r['w'] - 8, r['lb'] + 12 - r['y'] - 4), full)
    r = dialog_rect(js, 'edit')
    bottom = min(r['fb'] + 12, r['y'] + r['h'] - 4)
    grab(s, 'edit-engine.png', (r['x'] + 4, r['fy'] - 12, r['w'] - 8, bottom - r['fy'] + 12), full)
    js('gBrowser.removeTab(window.__sesShotTab); await sleep(500); return 1;')


def load_png(path):
    import numpy as np
    data = Path(path).read_bytes()
    w, h = struct.unpack('>II', data[16:24])
    pos, idat = 8, b''
    while pos < len(data):
        n, tag = struct.unpack('>I4s', data[pos:pos + 8])
        if tag == b'IDAT':
            idat += data[pos + 8:pos + 8 + n]
        pos += 12 + n
    return np.frombuffer(zlib.decompress(idat), 'u1').reshape(h, 1 + w * 3)[:, 1:].reshape(h, w, 3)


def side_by_side(paths, out, gap=24):
    import numpy as np
    imgs = [load_png(p) for p in paths]
    h = max(i.shape[0] for i in imgs)
    bg = np.array([236, 236, 238], 'u1')
    canvas = np.empty((h, sum(i.shape[1] for i in imgs) + gap * (len(imgs) - 1), 3), 'u1')
    canvas[:] = bg
    x = 0
    for i in imgs:
        canvas[:i.shape[0], x:x + i.shape[1]] = i
        x += i.shape[1] + gap
    _png(out, canvas.shape[1], h, canvas.tobytes())
    print(f'{out.name} {canvas.shape[1]}x{h}', flush=True)


# The engine editor's icon preview: its size against the real selector's engine icon
# for each Selector Size, and the Automatic icon following a typed address. Prints
# PASS or FAIL. Not run by default (no picture).
EDITOR_CHECK = r'''
  const P = Services.prefs, doc = window.__sesShotTab.linkedBrowser.contentDocument, cw = doc.defaultView, out = [];
  const d = [...doc.querySelectorAll('.sineItem dialog')].find(d => d.open);
  const row = [...d.querySelectorAll('.ses-manager-row')].find(r => r.textContent.includes('YouTube'));
  [...row.querySelectorAll('button')].find(b => b.textContent === 'Edit').click(); await sleep(800);
  const preview = d.querySelector('.ses-icon-preview'), url = d.querySelector('[name="ses-url"]');
  const page = gBrowser.tabs.find(t => t.linkedBrowser?.currentURI?.spec.includes('/search?q='));
  for (const size of ['small', 'normal', 'large']) {
    P.setStringPref('extension.search-engine-select.size', size);
    gBrowser.selectedTab = page; await sleep(900);
    const icon = [...document.querySelectorAll('#search-engine-switcher-container img')].find(i => i.getBoundingClientRect().width);
    const real = icon ? Math.round(icon.getBoundingClientRect().width * 10) / 10 : null;
    gBrowser.selectedTab = window.__sesShotTab; await sleep(700);
    const drawn = Math.round(preview.getBoundingClientRect().width * 10) / 10;
    out.push([`${size}: preview ${drawn}px, selector icon ${real}px`, real !== null && Math.abs(real - drawn) < 0.6]);
  }
  P.setStringPref('extension.search-engine-select.size', 'normal');
  const before = preview.getAttribute('src'), original = url.value;
  const type = async value => { url.focus(); url.value = value; url.dispatchEvent(new cw.Event('input', {bubbles: true})); await sleep(900); return preview.getAttribute('src'); };
  const half = await type('https://search.exa');
  out.push(['a half-typed address keeps the current icon', half === before, half]);
  const typed = await type('https://search.example/?q={searchTerms}');
  // The first candidate is the typed site's own icon; it may then fall back (no such site).
  out.push(['the Automatic icon follows the typed address', typed !== before, typed]);
  const back = await type(original);
  out.push(['the original address brings the engine icon back', back === before, back]);
  [...d.querySelectorAll('button')].find(b => b.textContent === 'Cancel edit' && !b.hidden)?.click();
  // A redraw still pending when the edit ends must not run: type, end the edit at
  // once, then put an address in the box without typing (a surviving timer would
  // draw that address's icon).
  [...row.querySelectorAll('button')].find(b => b.textContent === 'Edit').click(); await sleep(800);
  url.focus(); url.value = 'https://unsaved.example/?q={searchTerms}'; url.dispatchEvent(new cw.Event('input', {bubbles: true}));
  [...d.querySelectorAll('button')].find(b => b.textContent === 'Cancel edit' && !b.hidden)?.click();
  const ended = preview.getAttribute('src');
  url.value = 'https://late.example/?q={searchTerms}'; await sleep(900);
  const late = preview.getAttribute('src');
  out.push(['a redraw pending when the edit ends does not run', late === ended && !/unsaved|late\.example/.test(late || ''), late]);
  url.value = '';
  // The same for Back up and reset invalid settings: broken settings, Configure
  // opened again, an address typed, then the reset at once.
  const KEY = 'extension.search-engine-select.engines', saved = P.getStringPref(KEY, '');
  P.setStringPref(KEY, '{broken');
  d.close(); await sleep(300);
  d.closest('.sineItem').querySelector('.sineItemConfigureButton').click(); await sleep(1200);
  const resetButton = [...d.querySelectorAll('button')].find(b => b.textContent === 'Back up and reset invalid settings');
  const shownBefore = !!resetButton && !resetButton.hidden;
  url.focus(); url.value = 'https://unsaved.example/?q={searchTerms}'; url.dispatchEvent(new cw.Event('input', {bubbles: true}));
  resetButton?.click(); await sleep(100);
  const afterReset = preview.getAttribute('src');
  url.value = 'https://late.example/?q={searchTerms}'; await sleep(900);
  const lateReset = preview.getAttribute('src');
  out.push(['Back up and reset drops a pending redraw', shownBefore && P.getStringPref(KEY + '-backup', '') === '{broken'
    && lateReset === afterReset && !/unsaved|late\.example/.test(lateReset || ''), shownBefore, lateReset]);
  url.value = '';
  if (saved) P.setStringPref(KEY, saved); else P.clearUserPref(KEY);
  P.clearUserPref(KEY + '-backup');
  return out;'''


def editor(s, js, full):
    js(OPEN_SETTINGS)
    for label, ok, *rest in js(EDITOR_CHECK):
        print(('PASS ' if ok else 'FAIL ') + label, *rest, flush=True)
    js('gBrowser.removeTab(window.__sesShotTab); await sleep(500); return 1;')


# The settings' live selector preview against the real selector on the results
# page, for every Selector Size and Selector Colours: the drawn size at rest and
# pointed at, and the colours. Automatic draws two labelled rows (light and dark);
# the real selector, in a light or dark system with Zen's own setting following it
# or forced the other way, must equal the row of the scheme it is in. Prints PASS or
# FAIL, and with SES_COMPARE_OUT set writes one picture per colour there: the real
# selector (at rest, pointed at) beside the preview, a row per size.
# Where the icon sits in the selector and how much of it the button shows (the
# button clips its content): 1.3.8's preview centred the icon at rest and cut off
# 3px of it, while sizes and colours still matched.
ICON_GEOMETRY = r"""const half = v => Math.round(v * 2) / 2, ir = img.getBoundingClientRect(), br = sel.getBoundingClientRect();
  const geometry = {iconAt: [half(ir.left - r.left), half(ir.top - r.top)],
    iconSeen: [half(Math.min(ir.right, br.right) - Math.max(ir.left, br.left)), half(Math.min(ir.bottom, br.bottom) - Math.max(ir.top, br.top))],
    radius: W.getComputedStyle(sel).borderTopLeftRadius};"""
REAL = r"""const c = C(), sel = c.querySelector('#ses-engine-select'), span = sel.querySelector('span'), img = sel.querySelector('img');
  const r = c.getBoundingClientRect(), cs = getComputedStyle(c), W = window;
  """ + ICON_GEOMETRY + r"""
  return {size: [Math.round(r.width * 2) / 2, Math.round(r.height * 2) / 2], icon: Math.round(img.getBoundingClientRect().width * 2) / 2,
          colours: [cs.backgroundColor, cs.borderTopColor, getComputedStyle(span).color], name: span.textContent,
          iconSrc: img.currentSrc, iconLoaded: img.complete && img.naturalWidth > 0, ...geometry, at: [r.left, r.top, r.width, r.height]};"""
DRAWN = r"""const doc = window.__sesShotTab.linkedBrowser.contentDocument, cw = doc.defaultView;
  const sx = cw.mozInnerScreenX - window.mozInnerScreenX, sy = cw.mozInnerScreenY - window.mozInnerScreenY;
  const root = doc.getElementById('ses-selector-preview');
  if (!root || root.hidden) return null;
  const seen = e => e.getBoundingClientRect().width > 0;
  const groups = {}, shown = [];
  for (const g of root.querySelectorAll('.ses-preview-scheme')) {
    const all = [...g.querySelectorAll('.ses-preview-selector')].map(c => {
      const sel = c.querySelector('.ses-preview-engine'), span = sel.querySelector('span'), img = sel.querySelector('img');
      const r = c.getBoundingClientRect(), cs = cw.getComputedStyle(c), W = cw;
      """ + ICON_GEOMETRY + r"""
      return {size: [Math.round(r.width * 2) / 2, Math.round(r.height * 2) / 2], icon: Math.round(img.getBoundingClientRect().width * 2) / 2,
              colours: [cs.backgroundColor, cs.borderTopColor, cw.getComputedStyle(span).color], name: span.textContent,
              iconSrc: img.currentSrc || img.src, iconLoaded: img.complete && img.naturalWidth > 0, ...geometry};
    });
    const label = g.querySelector('.ses-preview-scheme-label');
    groups[g.dataset.scheme] = {rest: all[0], hover: all[1], shown: seen(g), label: seen(label) ? label.textContent : null};
    if (seen(g)) shown.push(g.getBoundingClientRect());
  }
  const top = Math.min(...shown.map(r => r.top)), bottom = Math.max(...shown.map(r => r.bottom));
  const left = Math.min(...shown.map(r => r.left)), right = Math.max(...shown.map(r => r.right));
  const row = doc.getElementById('extension-search-engine-select-size');
  return {groups, area: [sx + left, sy + top, right - left, bottom - top], aboveSize: root.nextElementSibling === row};"""
# (colour, system dark, Zen's own scheme: 2 follows the system, 0 forces Dark, 1 forces Light)
PREVIEW_CASES = [('auto', False, 2), ('auto', True, 2), ('auto', False, 0), ('auto', True, 1),
                 ('dark', False, 2), ('light', False, 2), ('amoled', False, 2)]
ZEN_SCHEME = {2: '', 0: ', Zen set to Dark', 1: ', Zen set to Light'}
LONG_NAME = 'Example Search for Very Long Engine Names'
# The preview's selector against its page strip, as seen (the strip clips).
BOUNDS = r"""const doc = window.__sesShotTab.linkedBrowser.contentDocument;
  return [...doc.querySelectorAll('#ses-selector-preview .ses-preview-selector')].filter(c => c.getBoundingClientRect().width).map(c => {
    const r = c.getBoundingClientRect(), p = c.parentNode.getBoundingClientRect();
    return {inside: r.left >= p.left - 0.5 && r.right <= p.right + 0.5 && r.top >= p.top - 0.5 && r.bottom <= p.bottom + 0.5,
            selector: [r.left, r.right, r.top, r.bottom].map(Math.round), page: [p.left, p.right, p.top, p.bottom].map(Math.round),
            name: c.querySelector('span').textContent};
  });"""
# Compared between the real selector and the preview. iconSrc: both show the same
# picture; only with SES_REAL_ICON, where both load one real icon (see real_icon()),
# and then each side must also have loaded exactly that icon (not a fallback).
COMPARED = ('size', 'icon', 'iconAt', 'iconSeen', 'radius', 'colours', 'name', 'iconSrc')
SHOWN = ('size', 'icon', 'iconAt', 'iconSeen', 'radius', 'colours')
COLOUR_NAMES = {'auto': 'Automatic', 'dark': 'Dark', 'light': 'Light', 'amoled': 'AMOLED (Pure Black)'}


def real_icon(js, name):
    """Give the local test engine a real engine's icon: the bytes Zen ships for
    that engine (Google, Bing, DuckDuckGo), as a data: address, so the real
    selector and the preview load the same real picture. (The test engine's own
    plain-http icon is one the settings page doesn't load, so without this the
    preview showed a magnifier; and an icon that fills its square is what shows a
    clipped edge.) Returns the blob's type and size, and the icon address the
    engine now gives, which both sides must show."""
    return js(r"""const ss = (await ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs')).SearchService;
      const all = await ss.getVisibleEngines(), source = all.find(e => e.name === arguments[0]), ex = all.find(e => e.name === 'Example Search');
      const blob = await (await fetch(await source.getIconURL(32))).blob();
      const data = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
      await ex.changeIcon(data); await sleep(500);
      const page = gBrowser.tabs.find(t => t.linkedBrowser?.currentURI?.spec.includes('/search?q='));
      gBrowser.selectedTab = page; gBrowser.reloadTab(page); await until(() => !page.hasAttribute('busy')); await sleep(1500);
      return [blob.type, blob.size, await ex.getIconURL(32)];""", name)


def preview(s, js, full):
    icon = os.environ.get('SES_REAL_ICON')
    expected_icon = None
    if icon:
        kind, size, expected_icon = real_icon(js, icon)
        print(f"real icon: {icon}'s", [kind, size, expected_icon[:40]], flush=True)
    print('default engine:', js(r"""const ss = (await ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs')).SearchService;
           const ex = (await ss.getVisibleEngines()).find(e => e.name === 'Example Search');
           await ss.setDefault(ex, ss.CHANGE_REASON?.UNKNOWN ?? 0); await sleep(500); return (await ss.getDefault()).name;"""), flush=True)
    js(OPEN_SETTINGS)
    page = "window.__sesPage = window.__sesPage || gBrowser.tabs.find(t => t.linkedBrowser?.currentURI?.spec.includes('/search?q='));"
    out_dir = os.environ.get('SES_COMPARE_OUT')
    results = []
    for theme, dark, zen in PREVIEW_CASES:
        js(f"""const P = Services.prefs;
               for (const k of ['browser.theme.toolbar-theme', 'browser.theme.content-theme']) P.setIntPref(k, {2 if dark else 1});
               P.setIntPref('ui.systemUsesDarkTheme', {1 if dark else 0});
               P.setIntPref('zen.view.window.scheme', {zen});
               P.setStringPref('extension.search-engine-select.theme', '{theme}'); await sleep(800); return 1;""")
        rows = []
        for size in ['small', 'normal', 'large']:
            js(page + f"""Services.prefs.setStringPref('extension.search-engine-select.size', '{size}');
                   gBrowser.selectedTab = window.__sesPage; await until(() => C()?.style.display === 'flex'); await sleep(900); return 1;""")
            away()
            js('await sleep(700); return 1;')
            rest = js(REAL)
            x, y = rest['at'][0] + rest['at'][2] / 2, rest['at'][1] + rest['at'][3] / 2
            crop = (1280 - 250, y - 42, 250, 84)
            tag = f"{theme}-{'dark' if dark else 'light'}{'' if zen == 2 else '-zen-' + ('dark' if zen == 0 else 'light')}-{size}"
            s.grab(SCRATCH / f'real-rest-{tag}.png', crop=crop)
            pointer(move(x, y))
            js('await sleep(900); return 1;')
            hover = js(REAL)
            s.grab(SCRATCH / f'real-hover-{tag}.png', crop=crop)
            away()
            js('gBrowser.selectedTab = window.__sesShotTab; await sleep(1200); return 1;')
            drawn = js(DRAWN)
            if drawn:
                x, y, w, h = drawn['area']
                s.grab(SCRATCH / f'preview-{tag}.png', crop=(x, y, w, h))
            # Automatic: two labelled rows, and the real selector equals the row of
            # the scheme Zen uses. Other colours: one unlabelled row, equal to it.
            want = ('dark' if zen == 0 or (zen == 2 and dark) else 'light') if theme == 'auto' else 'light'
            groups = drawn and drawn['groups']
            layout = bool(groups) and (
                [groups['light']['shown'], groups['dark']['shown'], groups['light']['label'], groups['dark']['label']]
                == ([True, True, 'In light Zen', 'In dark Zen'] if theme == 'auto' else [True, False, None, None]))
            for state, real in (('at rest', rest), ('pointed at', hover)):
                got = groups and groups[want]['rest' if state == 'at rest' else 'hover']
                ok = bool(got) and all(got[k] == real[k] for k in COMPARED if icon or k != 'iconSrc') and drawn['aboveSize'] and layout
                if icon:
                    ok = ok and real['iconLoaded'] and got['iconLoaded'] and real['iconSrc'] == expected_icon
                print(('PASS ' if ok else 'FAIL ') + f"{COLOUR_NAMES[theme]} in {'dark' if dark else 'light'} system{ZEN_SCHEME[zen]}, {size}, {state}"
                      + (f", against the preview's {want} row" if theme == 'auto' else '') + ':',
                      'real', {k: real[k] for k in SHOWN}, 'preview', got and {k: got[k] for k in SHOWN},
                      '' if layout else f'rows {groups and {k: (v["shown"], v["label"]) for k, v in groups.items()}}', flush=True)
            rows.append((size, tag))
        if out_dir:
            name = f"{theme}-{'dark' if dark else 'light'}-zen" if zen == 2 else f"{theme}-{'dark' if dark else 'light'}-system-zen-set-{'dark' if zen == 0 else 'light'}"
            compose(rows, Path(out_dir) / f"ses-preview-vs-real-{icon.lower() + '-icon-' if icon else ''}{name}.png",
                    f"Selector Colours: {COLOUR_NAMES[theme]}, {'dark' if dark else 'light'} system{ZEN_SCHEME[zen]}"
                    + (f" ({icon}'s icon)" if icon else ''))
    # A long engine name at Large, pointed at, fits its strip, with the sidebar on either side.
    js(f"""const ss = (await ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs')).SearchService;
      if (!(await ss.getVisibleEngines()).some(e => e.name === '{LONG_NAME}'))
        await ss.addUserEngine({{name: '{LONG_NAME}', url: arguments[0] + '/search?long=1&q={{searchTerms}}', alias: ''}});
      await ss.setDefault((await ss.getVisibleEngines()).find(e => e.name === '{LONG_NAME}'), ss.CHANGE_REASON?.UNKNOWN ?? 0);
      Services.prefs.setStringPref('extension.search-engine-select.size', 'large');
      Services.prefs.setStringPref('extension.search-engine-select.theme', 'auto');
      gBrowser.selectedTab = window.__sesShotTab; await sleep(1500); return 1;""", BASE[0])
    for side in (False, True):
        js(f"Services.prefs.setBoolPref('zen.tabs.vertical.right-side', {'true' if side else 'false'}); await sleep(1200); return 1;")
        got = js(BOUNDS)
        ok = len(got) == 4 and all(g['inside'] for g in got) and all(g['name'] == LONG_NAME for g in got)
        print(('PASS ' if ok else 'FAIL ') + f"long name at Large fits its strip, sidebar on the {'right' if side else 'left'}:", got, flush=True)
        if out_dir:
            x, y, w, h = js(DRAWN)['area']
            s.grab(Path(out_dir) / f"ses-preview-long-name-large-sidebar-{'right' if side else 'left'}.png", crop=(x, y, w, h))
    js("""Services.prefs.setBoolPref('zen.tabs.vertical.right-side', false);
      const ss = (await ChromeUtils.importESModule('moz-src:///toolkit/components/search/SearchService.sys.mjs')).SearchService;
      await ss.setDefault((await ss.getVisibleEngines()).find(e => e.name === 'Example Search'), ss.CHANGE_REASON?.UNKNOWN ?? 0);
      Services.prefs.setStringPref('extension.search-engine-select.size', 'normal'); await sleep(800); return 1;""")
    # Off, the preview hides with the rows it belongs to.
    js("Services.prefs.setBoolPref('extension.search-engine-select.enabled', false); gBrowser.selectedTab = window.__sesShotTab; await sleep(600); return 1;")
    hidden = js(DRAWN) is None
    js("Services.prefs.setBoolPref('extension.search-engine-select.enabled', true); await sleep(600); return 1;")
    shown = js(DRAWN) is not None
    print(('PASS ' if hidden and shown else 'FAIL ') + 'the preview hides while the selector is off and comes back', hidden, shown, flush=True)
    # Loaded twice, then unloaded (as Sine can do): one preview, then none.
    counts = js(r"""const doc = window.__sesShotTab.linkedBrowser.contentDocument, w = doc.defaultView;
      const n = () => doc.querySelectorAll('#ses-selector-preview').length;
      Services.scriptloader.loadSubScript('chrome://sine/content/search-engine-select/search-engine-select-runtime.uc.js', w);
      await sleep(1200); const twice = n();
      w.__searchEngineSelect.unload(); await sleep(300); const gone = n();
      Services.scriptloader.loadSubScript('chrome://sine/content/search-engine-select/search-engine-select-runtime.uc.js', w);
      await sleep(1200); return [twice, gone, n()];""")
    print(('PASS ' if counts == [1, 0, 1] else 'FAIL ') + 'loaded twice: one preview; unloaded: none; loaded again: one', counts, flush=True)
    js("""const P = Services.prefs; P.setIntPref('ui.systemUsesDarkTheme', 0);
          for (const k of ['browser.theme.toolbar-theme', 'browser.theme.content-theme']) P.setIntPref(k, 1);
          P.setIntPref('zen.view.window.scheme', 2);
          P.setStringPref('extension.search-engine-select.theme', 'auto'); P.setStringPref('extension.search-engine-select.size', 'normal');
          gBrowser.removeTab(window.__sesShotTab); await sleep(500); return 1;""")


def compose(rows, out, title):
    from PIL import Image, ImageDraw, ImageFont
    font = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
    cells = [(size, Image.open(SCRATCH / f'real-rest-{tag}.png'), Image.open(SCRATCH / f'real-hover-{tag}.png'),
              Image.open(SCRATCH / f'preview-{tag}.png')) for size, tag in rows]
    pad, gap = 24, 16
    rw = cells[0][1].width * 2 + gap
    W = pad * 3 + rw + max(c[3].width for c in cells)
    H = 100 + sum(max(c[1].height, c[3].height) + 50 for c in cells)
    img = Image.new('RGB', (W, H), (236, 236, 238))
    d = ImageDraw.Draw(img)
    d.text((pad, 16), title, fill=(20, 20, 20), font=font(26))
    d.text((pad, 60), 'On a search page: at rest, pointed at', fill=(80, 80, 80), font=font(20))
    d.text((pad * 2 + rw, 60), 'Settings preview: at rest, pointed at', fill=(80, 80, 80), font=font(20))
    y = 96
    for size, a, b, p in cells:
        d.text((pad, y), {'small': 'Small', 'normal': 'Normal', 'large': 'Large'}[size], fill=(20, 20, 20), font=font(22))
        y += 30
        img.paste(a, (pad, y)); img.paste(b, (pad + a.width + gap, y)); img.paste(p, (pad * 2 + rw, y))
        y += max(a.height, p.height) + 20
    img.save(out)
    print('picture', out, img.size, flush=True)


SHOTS = {'menu': menu, 'rtl': rtl, 'panes': panes, 'hero': hero, 'at-rest': at_rest, 'themes': themes, 'settings': settings, 'editor': editor, 'preview': preview}
CHECKS = {'editor', 'preview', 'menu', 'panes', 'rtl'}


def main():
    names = [a for a in sys.argv[1:] if not a.startswith('--')]
    full = '--full' in sys.argv
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Handler)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}'
    BASE[:] = [base]
    OUT.mkdir(exist_ok=True)
    SCRATCH.mkdir(parents=True, exist_ok=True)
    display = os.environ.get('ZENSHOT_DISPLAY', '127.0.0.1:95')
    prefs = {**PREFS, 'intl.l10n.pseudo': 'bidi'} if 'rtl' in names else PREFS
    with Screen(size=(1280, 1040 if names == ['settings'] else 800), scale=2, display=display) as s, s.zen('ses-shots', mods=[REPO], prefs=prefs) as z:
        z.ready()
        ZEN.append(z)
        s.fit(z)
        time.sleep(2)
        js = lambda body, *a: z.m.chrome(WRAP % body, *a)
        print(js(SETUP, base), flush=True)
        for name in names or [n for n in SHOTS if n not in CHECKS]:
            SHOTS[name](s, js, full)
    srv.shutdown()


if __name__ == '__main__':
    main()
