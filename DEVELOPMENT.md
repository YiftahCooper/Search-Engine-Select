# Development notes

Technical detail for people changing or reviewing this mod. The user guide is
[README.md](README.md).

## Build and test

The runtime `search-engine-select-runtime.uc.js` is generated from `src/` by `build.mjs`.
Sine installs the whole repository but loads only the files named in `theme.json`
(`theme.json`, `preferences.json`, `style.css`, `search-engine-select-runtime.uc.js`).

```sh
npm ci
npm test               # unit and behaviour tests (tests/*.test.mjs)
node build.mjs         # regenerate the runtime from src/
node build.mjs --check # confirm the runtime matches src/
```

`tests/README.md` describes the browser qualification and native probes.
`tools/readme_screenshots.py` regenerates the README pictures in a disposable Zen on a
private virtual screen (see its docstring); it uses a local fictional search engine.

When you change the runtime, bump the version in `src/switcher.js` (header),
`theme.json` (`version`, `updatedAt`) and `CHANGELOG.md`.

## Where settings are stored

Settings are Zen preferences under `extension.search-engine-select.*`. The engine list,
order, overrides and cached custom images are one JSON value in
`extension.search-engine-select.engines`. Ordinary mod updates keep these preferences.

Version 1, 2 and 3 engine settings are read without changing the stored value. The first
successful edit saves version 4, keeping entries, order, removals and icon overrides
while separating "unchecked" from "removed". Older editors do not support version 4;
downgrading needs a settings backup. Invalid stored data is preserved and blocked rather
than silently replaced; the recovery button backs it up to a preference before resetting.
Combined engine settings are limited to 512 KiB.

## Icons and network requests

- The seven default additions use bundled artwork: no network request.
- Unedited browser engines use the icon Zen ships with them (`engine.getIconURL()`). If
  an engine has none, the selector tries the engine site's `/favicon.ico`, then Google's
  favicon service for public-looking host names (only the host name is sent; local and
  reserved names and IP addresses are excluded; no DNS lookup), then a local search icon.
- Custom and edited engines try their own site's `/favicon.ico`, then the local icon.
  There is no discovery of HTML icon links.
- Custom image URLs must be direct HTTPS images (PNG, JPEG, WebP, GIF, ICO or SVG, up to
  256 KB and 4096 pixels per side). They are downloaded without credentials or referrer,
  redirects are rejected, there is an eight-second timeout, and the result is stored as a
  static 32×32 PNG. After that, no further request is made. Avoid private tokens in
  image URLs: the URL is stored in the preference.

## Detection

The selector matches installed or configured GET search URLs by origin, path, search-term
field and fixed mode parameters. Reordered and extra parameters are allowed. Native
attribution parameters such as `t`, `client` and `source` are not required; fixed values
in user-configured URLs are. More specific modes (for example Images) win over a general
engine on the same endpoint. Ordinary websites do not become engines just because they
have a `q` or `search` parameter. Navigating away closes the selector.

POST search forms are not supported. A service that redirects to a different origin or
search path may need its final search URL configured explicitly. Google Maps uses the
documented Maps search URL; later navigation inside Maps can change the URL and hide the
selector.

## Lifecycle

One controller owns the selector in each browser window. Reload and unload clean up its
controls, observers and callbacks, so loading the script twice (Sine #790) leaves one
selector. Orphan roots from older versions are removed by exact element ID. Anonymous
callbacks from upstream versions cannot be unregistered; a browser restart clears them.
The runtime file name introduced in 1.2.1 must stay unchanged.

## Verification history

- 1.3.5 (December 2026): 92 unit tests; checked by hand in a disposable Zen 1.25.1b
  (Linux, Sine fixture): detection, plain/Ctrl/middle/Alt clicks, Hebrew and `&` in
  queries, drag limits, Glance and split-view placement, sidebar on the right, compact
  mode, the three colour choices and sizes, the Configure dialog in light and dark,
  double loading and disable/enable, a second window.
- 1.3.4: 89 automated tests; runtime equality and syntax checks.
- 1.3.3: a disposable Chromium run passed 17 production-runtime interaction and layout
  checks (Zen services simulated). Disposable headless Linux and Windows 11 Zen 1.23.2b
  with real Sine verified route recognition, click gestures, query fidelity, icon
  decoding, the Configure list and drafts, cleanup and restart persistence. The Windows
  native drag test reordered an engine in Sine's Configure dialog.

The owner's everyday profile was never used; everyday acceptance is separate.
