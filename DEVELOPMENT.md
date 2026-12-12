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
`readme_screenshots.py menu panes` checks clicks, dragging and list bounds
at all three sizes, then checks the button and menu on every page of three
split layouts. Run `readme_screenshots.py rtl menu panes` for a mirrored
window, including both sidebar positions in normal and compact mode.
`readme_screenshots.py editor` is a check, not a picture: it prints PASS or FAIL for the
engine editor's icon preview (its size against the selector's icons, and the Automatic
icon following a typed address, and a redraw still pending when the edit ends
being dropped, also by Back up and reset invalid settings).
`readme_screenshots.py preview` checks the settings preview (`src/selector-preview.js`)
against the real selector on a results page, for each size and colour in light and dark
Zen: size at rest and pointed at, icon size, where the icon sits and how much of it the
button shows, the button's corners, background, border and text colours. It also checks
that the preview hides while the selector is off and that loading twice leaves one
preview. With `SES_COMPARE_OUT=<folder>` it writes side-by-side pictures there. Run it
with `SES_REAL_ICON=Google` (or Bing, DuckDuckGo) too: the local test engine then wears
that engine's real icon from Zen, so both sides show the same real picture and it also
checks they do. The test engine's own icon is on plain http, which the settings page
doesn't load, and a magnifier hid 1.3.8's cut-off icon.
`tools/remember_position_shots.py` checks that a drag is remembered across a restart,
for a new install and for a profile with the retired Remember Where I Drag It saved Off
(ignored, and left as it was), with pictures of each step.

When you change the runtime, bump the version in `src/switcher.js` (header),
`theme.json` (`version`, `updatedAt`) and `CHANGELOG.md`.

## Where settings are stored

The three settings that need the selector carry Sine `conditions` on
`extension.search-engine-select.enabled`. Sine (upstream `main`, December 2026) runs the
condition check before the row is appended, so on opening every conditional row shows;
`syncRows()` in `src/sine-settings.js` applies the condition once the rows exist and on
each change of that pref.

Debug logging has no control in the settings window since 1.3.7. Set
`extension.search-engine-select.debug-mode` to `true` in `about:config` to write debug
messages to the Browser Console. Sine shows only a setting's `label`; a description goes
after a `\n` in the label (the `description` field earlier releases used is never shown).


Sine writes a setting's default into the user's preferences when its settings page
lists the mod, but only if that preference does not exist yet. An earlier install that
never opened the settings has no stored colour either, so Sine alone would move it to
the Automatic default (1.3.6). The script therefore settles the colour once, when it
loads and before the settings page can draw the menus:

- `y-coor` exists: an earlier release has run (every release since upstream 1.1.2,
  January 2026, stores it on its first start, this fork's included, and Sine never
  writes it). A missing colour, or an `auto` that only Sine
  can have written, becomes `dark`. Stored choices are kept.
- No `y-coor`: a new install. A missing colour becomes `auto`.
- Either way `theme-checked` is set, and the check never runs again. The style sheet
  shows Automatic only once `theme-checked` is true, so an earlier install never looks
  Automatic, even between an update and the next start of the script.
- Earlier releases offered "None", stored as `""`. Sine leaves such a dropdown unset and
  shows its first item, so `""` becomes what the selector showed: `normal` and `dark`.

Limit: a profile whose `y-coor` was reset by hand in `about:config` before updating
counts as new and gets Automatic.

Settings are Zen preferences under `extension.search-engine-select.*`.
`remember-position` (Remember Where I Drag It) was retired in 1.3.9: nothing reads or
writes it, and a saved value stays in the profile untouched. A drag always saves
`y-coor`. The engine list,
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
- The settings preview shows one engine's icon (your default engine, or the first in the
  selector's list) by the same rules, so opening the settings can make the same single
  favicon request the selector makes. It starts only while the settings dialog is open
  and the selector is on; an unfinished icon is dropped when either changes.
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

- 1.3.9 (December 2026): see the CHANGELOG. The cause of the cut-off preview icon,
  found by comparing every computed style of the real selector's parts with the
  preview's: Sine's settings stylesheet gives every `button` `justify-content: center`,
  and Zen's preferences stylesheet gives `groupbox button` a 5px `border-radius`
  (`!important`). The real selector's button has `normal` and 0. At rest the button is
  34px wide (`max-width`) with 40px of content (32px icon, 8px gap before the hidden
  name), so centring moved the icon 3px left, out of the clipping button. Round 5's
  check compared sizes and colours but not the icon's position, and its test engine's
  http icon showed as a magnifier in the preview. The check now compares the icon's
  place, its visible part and the corners, and can run with a real engine icon.

- 1.3.8 (December 2026): 117 unit tests. In a disposable Zen 1.25.1b (Linux, Sine
  fixture), `readme_screenshots.py preview` passed for Small, Normal and Large with
  Dark, Light and AMOLED (one row) and Automatic (two labelled rows) in a light and a
  dark system, and with Zen's own setting forced to Dark on a light system and to
  Light on a dark one: the real selector matched the preview's row for the scheme it
  was in, in size at rest and pointed at, icon size and colours. A long engine name at
  Large, pointed at, stayed inside its strip with the sidebar on either side. The
  settings page (about:preferences) gives buttons a minimum width, a minimum height
  and a bold 15px font; the preview resets those, otherwise it was twice as wide at
  rest. Automatic shows both rows (each with its own `color-scheme`, so `light-dark()`
  in the palette resolves as for the real selector) rather than detecting Zen's
  current scheme: two earlier attempts at detecting it missed cases (Zen's own
  Light/Dark setting, then system appearance changes without a preference change and
  themes that set the scheme). The settings page's image rule allows `https:`,
  `data:`, `blob:` and built-in icons but not `http:`, so an icon address on plain
  http falls back to the next source in the preview (the local test engine's
  `/favicon.ico` shows this).

- 1.3.6 (December 2026): checked in a disposable Zen 1.25.1b (Linux, Sine fixture):
  Automatic colours in light, dark and system-following Zen and in a private window
  (always dark, like Zen); Dark, Light and AMOLED unchanged in both Zen modes; Sine writes
  `auto` only when the colour preference does not exist yet, and an existing `dark` or
  `light` value stays; the selector is hidden while the floating address bar is open
  (Ctrl+L) and back after Escape; a mouse-opened address bar in the sidebar does not
  hide it. After review, in fresh profiles: a new install got `auto` and the
  Automatic look; profiles standing in for earlier installs (a stored `y-coor` with no
  colour, with Sine's `auto`, with `""` for both menus, or with Light) started Dark,
  Dark, Normal and Dark, and Light, and Sine's settings showed the same values after
  listing the mod. Clearing `theme-checked` showed Dark with the colour still `auto`.
  While a window-modal dialog (`gDialogBox`) was open over the floating address bar,
  Zen closed the bar's popover but left `zen-floating-urlbar="true"`; the selector now
  stays visible then (the earlier rule matched and hid it). After the dialog the bar
  reopened, and Escape brought the selector back.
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
