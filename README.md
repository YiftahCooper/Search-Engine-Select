# Search Engine Select

A small button on the edge of every search-results page. Click it, pick another engine,
and the same words are searched there: Google to YouTube, Bing to Google Maps, without
retyping.

![A search-results page in Zen. On the right edge, the selector is open and lists Google, Bing, DuckDuckGo, Example Search, Google Images, YouTube, Google Maps, Google Scholar, Reddit, Reddit via Google and PDFs via Google.](screenshots/hero.png)

*A fork of [Search Engine Select by Bibek Bhusal](https://github.com/Vertex-Mods/Search-Engine-Select),
maintained by YiftahCooper. Version 1.3.13.*

## Features

### Switch engine on a results page

The button appears only on a results page of an engine it knows: the engines installed
in Zen (Settings → Search) plus the extra ones in its own list. It sits on the right edge
of the window (the left if Zen's sidebar is on the right) and shows the current engine's
icon. Point at it to see the engine's name. Press Escape to close the list.

![Left: the selector at rest, only an icon at the window edge. Right: with the pointer over it, it also shows the engine name and a drag handle.](screenshots/at-rest-and-hover.png)

- **Click** an engine to search there in the same tab. If you are on a pinned tab,
  Zen may open the new website in another tab to keep your pin in place.
- **Ctrl-click** (Command-click on a Mac) or **middle-click** to search in a background
  tab. If the page is in a container, the new tab uses the same container.
  Turn off **Ctrl-Click or Middle-Click Searches in a New Tab** to ignore those clicks.
- **Alt-click** to search in Glance (Zen's preview window that floats over the page).
  If you're already in Glance, the search replaces the page in that preview.

Your words carry over exactly, other alphabets and symbols such as `&` included.
In split view and Glance, the button follows the active page. While Zen's floating
address bar is open (after Ctrl+L, for example), the button steps aside and comes
back when the bar closes.

**Show the Selector on Search Pages** (on by default) turns the button off everywhere.

### Move it

Drag the dotted handle up or down. It stays at that height, also after you restart Zen.
(Before version 1.3.9 a setting, Remember Where I Drag It, could make a drag last only
until a restart. It is gone, and a drag is always remembered.)

### Size and colours

**Selector Size** is Small, Normal (the default) or Large, for the button and its list.
**Selector Colours**:

![The selector in its three fixed colours: Dark, Light and AMOLED. Automatic uses the Light look in light Zen and the Dark look in dark Zen.](screenshots/themes.png)

- **Automatic** (the default for new installs): Light when Zen is light, Dark when Zen is
  dark.
- **Dark**, **Light** or **AMOLED (Pure Black)**: always that look.

Above **Selector Size**, the settings show the selector at its real size, at rest and as
when you point at it, with your default engine (or the first engine in your list, if
you hid the default from the selector). With **Automatic** it shows both looks, one
row labelled *In light Zen* and one *In dark Zen*. It changes as soon as you pick
another size or colour, so you can try them without opening a search page.

If you used the mod before version 1.3.6, your colours stayed as they were (Dark unless
you had changed them). Choose Automatic to switch.

### Your own engine list

Besides Zen's own engines, the list has seven extra entries: **Google Images, YouTube,
Google Maps, Google Scholar, Reddit, Reddit via Google** (Google results from reddit.com
only) and **PDFs via Google** (Google results that are PDF files). Switching away from the
last two removes the `site:reddit.com` or `filetype:pdf` they added.

The **Search Engines** list in the settings changes all of this, without touching Zen's
own search settings:

![The settings: Show the Selector on Search Pages, a preview of the selector at rest and pointed at, in light Zen and in dark Zen, Selector Size, Selector Colours set to Automatic, Ctrl-Click or Middle-Click Searches in a New Tab, then the Search Engines list with a drag handle, a checkbox and Move up, Move down, Edit and Remove buttons for each engine.](screenshots/settings.png)

- **Order:** drag an engine's dotted handle, or use **Move up** and **Move down**.
- **Hide:** uncheck an engine to keep it in the list but take it off the button.
  If you hide every engine, the button disappears until you check one again.
- **Remove:** takes it out of the list. Zen's engines and the seven extra ones can be
  brought back under **Removed Engines**. One you added yourself is gone for good, so
  uncheck it instead if you may want it again.
- **Add:** fill in **Engine Name** and **Search URL** below the list. Write
  `{searchTerms}` where the words go, as in `https://example.com/search?q={searchTerms}`.
  It must start with `https://`.
- **Edit:** change an engine's name, address or icon.

![Editing the YouTube entry: Engine Name, Search URL with {searchTerms}, the Icon menu set to Automatic (Default), the YouTube icon with Reset to default, and Save engine and Cancel edit buttons.](screenshots/edit-engine.png)

For the icon, keep **Automatic** (the website's own icon, which the preview updates as
you type the address), pick a built-in symbol (Picture, PDF Document, Discussion, Map,
Book or Search), or choose **Image From a Web Address** and paste the address of an
HTTPS image. The preview is drawn at the selector's size. Choose **Load preview**, then **Save engine**. The image is
downloaded once, made small and saved with your settings, so it works offline.

## Settings

Settings apply as soon as you change them, except in the engine list: a new or edited
engine is kept only when you press **Add engine** or **Save engine**. The preview, size,
colours and the click setting show only while the selector is on; the engine list is
always there.

| Setting | What it does | Default |
| --- | --- | --- |
| Show the Selector on Search Pages | Turns the button on or off ([Switch engine](#switch-engine-on-a-results-page)). The engine list keeps your choices. | On |
| Selector Size | Small, Normal or Large ([Size and colours](#size-and-colours)). | Normal |
| Selector Colours | Automatic, Dark, Light or AMOLED (Pure Black). | Automatic |
| Ctrl-Click or Middle-Click Searches in a New Tab | Off: those clicks do nothing. | On |
| Search Engines | Order, hide, remove, add and edit engines ([Your own engine list](#your-own-engine-list)). | Zen's engines and seven extras |

## Privacy

The extra engines' icons are built in, and Zen's engines use the icons Zen ships. For an
engine you add, the mod asks that website for its small icon (`/favicon.ico`). If one of
Zen's engines has no icon and its website gives none, the mod asks Google's icon service,
sending only the site's name: never your search words, and never local or private
addresses. Your search words go only to the engine you click.

## Limits and problems

- It recognises ordinary search addresses only. A site that searches with a hidden form,
  or jumps to another address after searching, may not show the button. Add the results
  address you see after a search as your own engine, with your words replaced by
  `{searchTerms}`.
- Google Maps changes its address as you move the map, and the button may disappear.
- The settings page loads only secure images, so in the settings preview an engine icon
  that comes from a plain `http://` address is skipped: the preview tries the next icon
  source and may show a plain magnifier, where the selector on a search page can show
  the icon.
- "Saved engine settings are invalid": the stored list is damaged. The settings show a
  button that backs it up and starts a fresh list.
- Two buttons, or the old one still there: this fork and the original are both
  installed. Remove one in Sine.
- On Zen 1.26b for Linux, we checked all three button sizes with the sidebar on
  either side, including a short window and a long engine list. We also checked
  stacked, side-by-side and three-page splits and Glance.
- Tested on Zen 1.25.1b (December 2026) on Linux in a fresh profile, light and dark, with
  the sidebar on either side, compact mode, split view and Glance. Zen has no official
  mod interface, so a Zen update can break things; please report it.

## Credits and licence

Created by [Bibek Bhusal](https://github.com/Vertex-Mods/Search-Engine-Select)
(Vertex-Mods); this fork is based on upstream version 1.1.32 (details in
`UPSTREAM.json`). MIT licence, see [LICENSE](LICENSE). Changes are in
[CHANGELOG.md](CHANGELOG.md); notes for developers in [DEVELOPMENT.md](DEVELOPMENT.md).

## Install

Install this address in Sine. It replaces the original mod (same mod ID), so don't
install both.

```text
https://github.com/YiftahCooper/Search-Engine-Select
```

It runs JavaScript, so Sine's **Enable installing JS from unofficial sources** must be on.
The settings are under the gear on its card in **More settings → Sine Mods**. More in
[Zen-Mods: Installation](https://github.com/YiftahCooper/Zen-Mods#installation).
