# Search Engine Select

Search for *how to mend a zip* on Google, then try the same words on YouTube
without typing them again. On a results page the mod recognises in
[Zen Browser](https://zen-browser.app/), click the small button at the edge
of the page and choose another search engine.

![The selector open on a results page, with choices including Google, YouTube, Google Maps and Reddit.](screenshots/hero.png)

*Version 1.3.14. YiftahCooper's fork of
[Bibek Bhusal's Search Engine Select](https://github.com/Vertex-Mods/Search-Engine-Select).*

## Choose where to see the results

The button shows the current engine's icon. Point at it to see the name,
click to open the list, then choose how to open your next search.

![At rest the button shows an icon. Pointing at it reveals the engine name and a dotted handle.](screenshots/at-rest-and-hover.png)

- **Click** an engine to use the same tab. From a pinned tab (a tab you keep
  in the sidebar), Zen may open another tab to keep your pin in place.
- **Ctrl-click** (Command-click on a Mac) or **middle-click** to open a
  background tab. This lets you compare results later. If you use a container
  (a separate sign-in session), the new tab stays in the same container.
  **Open Searches in a Background Tab** is on by default.
  Turn it off to ignore these clicks.
- **Alt-click** to open Glance (Zen's floating page preview). If you're
  already in Glance, the new results replace the page in that preview.
  If you use [Glance Bubbles](https://github.com/YiftahCooper/Zen-Mods/tree/main/glance-bubbles),
  **Open New Glances** can send a new search straight to a bubble.

Scroll inside a long list to see more engines. You can also use **Tab** to
reach an engine and **Enter** to choose it. Press **Escape** or click
elsewhere to close the list. Searches can include other alphabets and symbols
like `&`.

## Move or hide the button

Look on the edge opposite Zen's sidebar. In Split View (several pages side by
side or stacked) and Glance, the button follows the active page. It hides
while Zen's floating address bar is open.

Drag the dotted handle up or down and release it. Zen remembers the height
after a restart. Switching tabs or leaving the window mid-drag cancels the
move.

In the [mod's settings](#install), **Show the Selector on Search Pages** is
on by default. Turn it off to hide the button. The preview, size, colour
and click options disappear too. You can still edit your engine list.

## Pick a size and colour

**Selector Size** changes the button and the list. Choose **Small**, **Normal**
(the default) or **Large**. **Selector Colours** starts at **Automatic**, which
follows Zen's light or dark appearance. You can also keep **Dark**, **Light**
or **AMOLED (Pure Black)** all the time.

![The three fixed colour choices, from left to right, are Dark, Light and AMOLED.](screenshots/themes.png)

The settings preview shows the button at its actual size, both at rest and
with the pointer over it. **Automatic** shows both the light and dark versions.
The preview uses your default engine, or the first available engine if you
hid the default. If you upgraded from before 1.3.6, your old colour choice
stays in place until you change it.

![The live preview in light and dark Zen above the size and colour menus, click option and Search Engines list.](screenshots/settings.png)

## Choose which engines to offer

Each row shows the icon you’ll see in the selector. The list starts with
the engines in **Zen Settings → Search**. The mod adds
up to seven more, skipping duplicates.

- **Google Images**, **YouTube**, **Google Maps** and **Google Scholar** search
  for pictures, videos, places and research papers.
- **Reddit** uses Reddit's own search. **Reddit via Google** asks Google to
  look only on Reddit.
- **PDFs via Google** limits Google results to PDF files.

When you leave a filtered Google search, the mod drops the `site:reddit.com`
or `filetype:pdf` it added. Your next engine gets the original words.

Under **Search Engines** in the mod's settings, changes affect only the
selector. Zen's default search engine stays the same.

- Drag the dotted handle beside an engine or use **Move up** and **Move down**.
- Uncheck an engine to hide it. If you hide every engine, the button disappears
  until you check one again.
- **Remove** takes an engine off the list. Under **Removed Engines**, use
  **Restore** to bring back Zen's engines or the built-in extras. Removing
  one you added yourself deletes it permanently. Uncheck it if you're unsure.
- **Edit** lets you change a name, address or icon. Choose **Save engine** to
  keep the changes or **Cancel edit** to discard them.

### Add a search site

1. Search the site for a single word, such as `zippers`. Copy the results
   address from Zen's address bar.
2. Below the list, enter an **Engine Name** and paste the address in **Search URL**.
   Replace the word with `{searchTerms}`. For example,
   `https://example.com/search?q=zippers` becomes
   `https://example.com/search?q={searchTerms}`.
3. Use an address starting with `https://` and include `{searchTerms}` exactly
   once. Choose an icon if you like, then click **Add engine**.

![Editing YouTube's name and search address, with an icon preview, Save engine and Cancel edit.](screenshots/edit-engine.png)

**Icon** starts at **Automatic**. The preview updates when you pause after
typing a valid address. You can also pick **Picture**, **PDF Document**,
**Discussion**, **Map**, **Book** or **Search**.

For a custom icon, choose **Image From a Web Address** and paste a direct
HTTPS link to an image up to 256 KB in **Image Address**. Click **Load preview**
and then **Add engine** or **Save engine**. The mod saves a small copy for
offline use. **Reset to default** returns to the automatic icon.

## If something looks wrong

- **No button on a results page?** The mod needs to recognise the search words
  in the address. If the site redirects you, try adding the final results
  address as a new engine. Sites that hide the words from the address may
  not work. Google Maps can also change its address as you move the map.
- **A magnifying glass in the preview?** The settings page skips images
  served over plain HTTP. The button on a results page may still show the icon.
- **“Saved engine settings are invalid”?** Choose **Back up and reset invalid
  settings** to keep a backup of the damaged list and start a fresh one.
- **Two buttons?** Check Sine for another copy of the mod.

## Privacy and compatibility

The mod sends your search to the engine you choose. The seven extras include
their icons. For an engine you add, the list and the automatic preview can request
the site's icon, even before you save an edit. For Zen's own engines, if neither Zen nor the
site supplies an icon, the mod may ask Google's icon service for one. That
request includes the site's name without your search words.

Tested with Sine in fresh Linux profiles on Zen 1.26b. Checks covered all three
sizes, the sidebar on either side, short windows, long lists, Glance and
layouts with two or three pages.

## Credits and licence

Created by [Bibek Bhusal (Vertex-Mods)](https://github.com/Vertex-Mods/Search-Engine-Select).
This fork builds on [version 1.1.32](UPSTREAM.json).
[MIT licence](LICENSE) · [Version history](CHANGELOG.md) · [Development notes](DEVELOPMENT.md)

## Install

Use the [Zen Mods installation guide](https://github.com/YiftahCooper/Zen-Mods#installation)
with **Enable installing JS from unofficial sources** turned on in Sine.

```text
https://github.com/YiftahCooper/Search-Engine-Select
```

This fork replaces the original. Both use the same mod ID, so install only one.
For settings, open **Settings → More settings → Sine Mods** and click the
gear on the mod's card.
