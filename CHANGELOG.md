# Changelog

Versions of this fork. Upstream history (1.1.32 and earlier) is in Git history and at
[Vertex-Mods/Search-Engine-Select](https://github.com/Vertex-Mods/Search-Engine-Select).

## 1.3.15 (13 December 2026)

- When you choose an engine, the row stays highlighted briefly as the list
  fades and the button folds away. The search starts right away. If you
  prefer reduced motion, the list closes immediately.

## 1.3.14 (13 December 2026)

- Settings now fit a narrower window. Each engine shows its icon as soon
  as you open the list, including when you expand Removed Engines.

## 1.3.13 (13 December 2026)

- In right-to-left windows, search and image addresses now read left to right
  as you type. Punctuation stays at the end of English instructions and errors.

## 1.3.12 (13 December 2026)

- Ctrl-click and middle-click keep the search page's container. Alt-click inside
  Glance switches engines in the open preview. Expanding it keeps the button
  against the page edge.
- Hiding all engines hides the button too. Editing a built-in extra such as
  YouTube keeps its place in the list.
- In settings, the keyboard follows an engine when you move or restore it.
  Cancelling an edit clears its error message.

## 1.3.11 (12 December 2026)

- In stacked and grid splits, the selector could sit over a different page from
  the one you were searching. The button and its drag limits now follow the
  active page, and the menu fits there whenever there is room.
- In a right-to-left Zen window, the button and menu no longer cover the sidebar.
- Switching tabs or leaving the window while dragging the selector cancels
  the drag and keeps the last position you saved.
- When opening a long list, the menu fits whole engine names where possible,
  including names that wrap onto several lines.

## 1.3.10 (12 December 2026)

- Clicking the centre of the resting icon now opens the list even when the
  selector expands under the pointer.
- Escape closes the list immediately. Moving focus away or dragging the selector also closes it.
- The list opens on the side with more room and scrolls within the window, even
  when the selector is near the middle of a short window.

## 1.3.9 (9 December 2026)

- The settings preview showed the engine's icon cut off at its edge at rest (most
  visible with Google's icon in the dark row), while the real selector shows the whole
  icon. The settings page centres the content of every button and rounds its corners;
  the selector's button, 34px wide at rest around 40px of icon and space, then showed
  the icon 3px out of place, and its corners rounded the icon's. The preview now undoes
  both, like the other settings-page styles it already reset. Checked against the real
  selector in a disposable Zen 1.25.1b with Google's own icon: the icon's place and the
  part of it shown now match too, for every size and colour, at rest and pointed at.
- **Remember Where I Drag It** is gone: a dragged selector always stays at that height,
  also after a restart (what the setting's default did). If you had turned it off, that
  saved choice is now ignored; it is left as it was, not deleted.
- Pressing the selector's drag handle without moving it no longer saves a new height.
  Before, in a window too short for your saved height, such a click saved the lower
  height the selector had moved to so it fits.

## 1.3.8 (9 December 2026)

- The settings show a live preview of the selector above **Selector Size**: at its real
  size, at rest and as when you point at it, with your default engine (or the first
  engine in your list, if you hid the default). It is drawn by the selector's own style,
  so it changes at once with **Selector Size** and **Selector Colours**. With
  **Automatic** it shows both looks, in light Zen and in dark Zen. It hides with the other selector settings
  while the selector is off, and it loads the engine's icon only while the settings are
  open and the selector is on. Checked against the real selector in a disposable Zen
  1.25.1b: the same width, height, icon size and colours for every size and colour, at
  rest and pointed at, and a long engine name fits at Large.

## 1.3.7 (8 December 2026)

A review of the settings window and README.
- Each setting now shows a short description under its name. Earlier versions had
  descriptions that Sine never displayed.
- Size, colours, dragging and the Ctrl-click/middle-click setting hide while the selector
  is turned off, since they do nothing then. They are also hidden when the settings open
  with the selector off: Sine checks such conditions before it puts the rows on the page,
  so the mod's settings script applies them too.
- Plainer names: **Show the Selector on Search Pages**, **Remember Where I Drag It**,
  **Ctrl-Click or Middle-Click Searches in a New Tab**, **AMOLED (Pure Black)**, and in the
  engine list **Search Engines**, **Engine Name**, **Removed Engines**, **Automatic
  (Default)** and **Image From a Web Address** for icons.
- **Write Debug Messages to the Browser Console** left the settings window. It still works
  from `about:config` (`extension.search-engine-select.debug-mode`) for anyone reporting
  a problem.
- In the engine editor, the **Automatic** icon preview follows the Search URL as you type
  it (once typing pauses; a half-typed address keeps the engine's current icon), and the
  preview is drawn at the selector's own size, so **Small** and **Large** show smaller and
  larger.
- README rewritten: features first, each setting explained where it applies.

## 1.3.6 (7 December 2026)

- New colour choice **Automatic**: the selector is light when Zen is light and dark when
  Zen is dark. It is the default for new installs. If you already use this mod, your
  colour stays as it is (Dark unless you changed it), even if you never opened the
  settings; pick Automatic in the settings to switch.
- The selector steps aside while Zen's floating address bar is open, so it no longer
  sits brightly on top of the shade around the bar. It comes back when the bar closes.
- Setting names in Title Case. The size and colour menus no longer offer a "None"
  choice that did nothing useful. If you had chosen "None", the settings now show what
  the selector really used: Normal and Dark.

## 1.3.5 (7 December 2026)

Fixes found while checking the mod on Zen 1.25.1b.

- Browser engines (Google, Bing, DuckDuckGo, ...) show their own icons from Zen again,
  without asking the website for a favicon. Firefox 126 and later had removed the way
  older versions found these icons. A slow icon answer can no longer replace an icon
  you just picked in the engine editor, or load anything after the mod is switched off.
- Dragging the selector to the very top no longer pushes part of it off the screen.
  A position saved that way by an older version is shown fully, without being changed.
- In Glance, the selector moves to the Glance's edge when the opening animation ends,
  instead of stopping where the page was halfway through the animation.
- Plainer, consistently written setting names. The icon menu in the engine editor
  lines up with the other fields.

## 1.3.4 (7 November 2026)

Performance and robustness fixes; settings and behaviour are otherwise unchanged.

- The selector no longer watches every change in the browser window's interface. It
  watches only where older versions placed their control.
- If the search service is not ready at startup, the selector retries a few times with
  increasing delays instead of staying off until restart. A later search-engine change
  also starts it.
- While the selector is hidden it skips position and layout work on tab switches,
  window resizes and split-view changes. Closing many tabs schedules one repositioning
  instead of one per tab.
- A remembered position from a taller window is kept on screen, and returns when the
  window grows again. The saved preference is not rewritten.
- Unused upstream code paths were removed, including the unused settings deep link.

## 1.3.3 (15 October 2026)

Custom-image downloads reject redirects, keeping the direct-HTTPS-image rule. A failed
load or refresh keeps the saved cached image.

## 1.3.2 (15 October 2026)

- Saving an engine edit after reordering or toggling another entry in the same Configure
  window keeps both changes. A truly stale window still cannot overwrite external changes.
- Multiline searches stay recognised and keep all search text when switching engines.
- Google Images stays recognised after Google's redirect from `udm=2` to `tbm=isch`;
  this alias is removed if its search URL is edited.

## 1.3.1 (7 October 2026)

- **One engine list.** Google Images, YouTube, Google Maps, Google Scholar, Reddit,
  Reddit via Google and PDFs via Google appear as ordinary entries next to the browser
  engines. Uncheck an engine to hide it while keeping its row, or remove it. Removed
  engines can be restored from **Removed engines**.
- Distinct bundled icons for all seven additions; they work offline.

## 1.3.0 (7 October 2026)

- Per-engine icons: default, a built-in symbol, or a direct HTTPS image URL that is
  downloaded once, converted to a small PNG and stored with the settings.
- Ctrl-click, Command-click on macOS, or middle-click an engine to search in a
  background tab (a setting turns this off).
- Switching away from Reddit via Google or PDFs via Google removes that preset's
  `site:reddit.com` or `filetype:pdf` before searching the next engine.

## 1.2.x and 1.1.34 (September–October 2026)

Engine management moved into Sine's mod settings; editable, ordered engine list;
the selector only appears on configured search pages; one selector per window.
