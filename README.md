# Search Engine Select

Searched Google but want the same search on YouTube, Bing or Google Maps? Search Engine
Select puts a small button on the edge of every search-results page. Click it, pick
another engine, and the same words are searched there. No retyping.

![A search-results page in Zen. On the right edge, the selector is open and lists Google, Bing, DuckDuckGo, Example Search, Google Images, YouTube, Google Maps, Google Scholar, Reddit, Reddit via Google and PDFs via Google.](screenshots/hero.png)

*Version 1.3.6. A mod for [Zen Browser](https://zen-browser.app/), maintained by
YiftahCooper as a fork of
[Search Engine Select by Bibek Bhusal](https://github.com/Vertex-Mods/Search-Engine-Select).*

## How it works

The button appears only on a results page of an engine it knows: the search engines
installed in Zen (Settings → Search), plus the extra ones in this mod's own list. On any
other page it stays out of the way. It sits on the right edge of the window (on the left
if Zen's sidebar is on the right), and shows the current engine's icon. Point at it to
see the engine's name. While Zen's floating address bar is open (for example after
Ctrl+L), the button steps aside, and it comes back when the bar closes.

![Left: the selector at rest, only an icon at the window edge. Right: with the pointer over it, it also shows the engine name and a drag handle.](screenshots/at-rest-and-hover.png)

## Install

1. Install [Sine](https://github.com/CosmoCreeper/Sine), the mod manager for Zen.
2. This mod runs JavaScript, so in Sine turn on **Enable installing JS from unofficial
   sources**.
3. In Sine, install from this GitHub address:

   ```text
   https://github.com/YiftahCooper/Search-Engine-Select
   ```

4. Restart Zen.

This fork replaces the original mod (it uses the same mod ID). Don't install both.

**Where its settings are:** in Sine Mods, click the gear on the Search Engine Select
card. In Zen 1.25, Zen's new settings window has a **Mods** button that opens an empty
page (a known Sine issue); instead choose **More settings**, then **Sine Mods** in the
list on the left. You can also type `about:preferences#sineMods` in the address bar.

## Using it

- **Switch engine:** click the button, then click an engine. The search runs again in
  the same tab.
- **Search in a new tab:** Ctrl-click (Command-click on a Mac) or middle-click an engine.
  The search opens in a background tab and you stay where you are.
- **Search in Glance:** Alt-click an engine. Glance is Zen's preview window that floats
  over the current page; close it to come back.
- **Move it:** point at the button and drag the dotted handle up or down. Zen remembers
  the height.

It works in split view (it sits on the edge of the page you are using) and in Glance.
Your search words carry over exactly, including other alphabets such as Hebrew, and
symbols such as `&`.

### The engine list

Besides Zen's own engines, the list has seven extra entries: **Google Images, YouTube,
Google Maps, Google Scholar, Reddit, Reddit via Google** (Google results from reddit.com
only) and **PDFs via Google** (Google results that are PDF files). When you switch away
from the last two, the added `site:reddit.com` or `filetype:pdf` is removed again.

The engine list in the mod's settings lets you change all of this:

![The mod's settings: six options at the top (Selector Colours set to Automatic), then the Search engines list with a drag handle, a checkbox and Move up, Move down, Edit and Remove buttons for each engine.](screenshots/settings.png)

- **Order:** drag an engine's dotted handle, or use **Move up** / **Move down**.
- **Hide or remove:** uncheck an engine to hide it from the button but keep it in the
  list. **Remove** takes it out of the list. Zen's own engines and the seven added ones
  can be brought back under **Removed engines**; an engine you added yourself is deleted
  for good, so uncheck it instead if you may want it again.
- **Add your own:** fill in **Engine name** and **Search URL** below the list. In the URL,
  write `{searchTerms}` where the words go, for example
  `https://example.com/search?q={searchTerms}`. It must start with `https://`.
- **Edit:** change an engine's name, address or icon.

None of this changes Zen's own search settings.

![Editing the YouTube entry: Engine name, Search URL with {searchTerms}, an Icon menu set to Default — automatic, the YouTube icon with Reset to default, and Save engine and Cancel edit buttons.](screenshots/edit-engine.png)

For the icon you can keep the default, pick a built-in symbol (picture, PDF, discussion,
map, book or search), or paste a direct link to an HTTPS image. The image is downloaded
once, made small, and saved with your settings, so it also works offline. Choose
**Load preview**, then **Save engine**.

## Settings

All of these apply at once, without a restart.

| Setting | Default | What it does |
| --- | --- | --- |
| Show the Engine Selector on Search Pages | On | Turns the button on or off. The engine list in the settings stays available. |
| Remember Where I Drag the Selector | On | Keeps the height you dragged it to, also after a restart. Off: after a restart it is back where it was before. |
| Selector Size | Normal | Small, Normal or Large. |
| Selector Colours | Automatic | **Automatic** is light when Zen is light and dark when Zen is dark. **Dark**, **Light** and **AMOLED** (pure black) always look the same. If you used this mod before version 1.3.6, your colours stay as they were (Dark unless you changed them); choose Automatic to switch. |
| Ctrl-Click or Middle-Click an Engine to Search in a New Background Tab | On | Off: those clicks do nothing; a plain click still works. |
| Write Debug Messages to the Browser Console | Off | Only useful when reporting a problem. |

![The selector in its three fixed colours: Dark, Light and AMOLED. Automatic uses the Light look in light Zen and the Dark look in dark Zen.](screenshots/themes.png)

## Good to know

- **Privacy:** the extra engines' icons are built in. Zen's own engines use the icons Zen
  ships. For engines you add, the mod asks that website for its small icon
  (`/favicon.ico`). If one of Zen's engines has no icon of its own and its website gives
  none, the mod asks Google's icon service for it, sending only the site's name (never
  your search words, and never local or private addresses). Your search words are only
  sent to the engine you click.
- It only recognises ordinary search addresses. Sites that search with a hidden form
  (POST), or that jump to a different address after searching, may not show the button;
  adding the final results address as your own engine usually fixes that.
- Google Maps can change its address as you move the map; the button may then disappear.
- Tested on Zen 1.25.1b (December 2026) on Linux in a fresh profile, in light and dark
  mode, with the sidebar on either side, compact mode, split view and Glance. Zen has no
  official mod interface, so a Zen update can break things; please report it.

## Troubleshooting

- **The button doesn't appear on a results page.** That engine isn't in the list, or
  the page's address doesn't match it. Add it under **Engine name** / **Search URL**
  using the address you see after a search, with your words replaced by
  `{searchTerms}`.
- **The settings page is empty in Zen 1.25.** Use **More settings → Sine Mods**, see
  [Install](#install).
- **Two buttons, or the old one still there.** You may have both this fork and the
  original installed. Remove one in Sine and restart Zen.
- **"Saved engine settings are invalid".** The stored list is damaged. The settings show
  a button that backs it up and starts a fresh list.

## Credits and licence

Created by [Bibek Bhusal](https://github.com/Vertex-Mods/Search-Engine-Select)
(Vertex-Mods); this fork is based on upstream version 1.1.32 (details in
`UPSTREAM.json`). MIT licence, see [LICENSE](LICENSE). Changes are listed in
[CHANGELOG.md](CHANGELOG.md); technical notes for developers are in
[DEVELOPMENT.md](DEVELOPMENT.md).
