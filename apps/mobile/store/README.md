# Store listing images

Everything the App Store and Google Play listings need, in English and Arabic.
Draft: the Arabic copy needs a native check and the owner's sign-off before upload.

| Folder in `out/` | Upload to |
|---|---|
| `app-store/{en,ar}/iphone-6.9/` | App Store Connect, iPhone 6.9" (1320x2868). Smaller iPhones scale from it |
| `app-store/{en,ar}/ipad-13/` | App Store Connect, iPad 13" (2064x2752) |
| `google-play/{en,ar}/phone/` | Play Console, phone screenshots (2160x3840) |
| `google-play/{en,ar}/tablet-7/`, `tablet-10/` | Play Console, tablet screenshots. Plain captures, because Google asks for no added text |
| `google-play/{en,ar}/feature-graphic.png` | Play Console, feature graphic (1024x500) |
| `google-play/icon-512.png` | Play Console, app icon (RGBA, full square) |

Upload in file name order. `alt-text.json` holds the alt text for each image, keyed by path.
Never put an Android capture in the App Store set, and never reuse the red screen of
slide 4 without its headline: alone it could be read as a staff alert.

The last slide differs on purpose. The App Store says "No internet needed"; Google Play must
not, because an Android device without the Arabic voice downloaded uses a network voice online
and is silent offline. The app prefers downloaded voices but cannot tell when none is, so do
not restore the claim on Play.

## Rebuild

Playwright is deliberately not a dependency of this repo. Install it once, anywhere:

```sh
mkdir -p ~/.speak-for-me-store && cd ~/.speak-for-me-store
npm init -y && npm install playwright && npx playwright install chromium-headless-shell
```

Then, from this folder, with Node 22.18 or later:

```sh
PLAYWRIGHT_DIR=~/.speak-for-me-store node build.mjs
```

The build fails if an image has the wrong size or an alpha channel, if text leaves its
area, touches the capture or exceeds its share of the height, if a glyph falls back from
Tajawal, if a crop runs past its capture, if alt text is over 140 characters, or if a
capture is missing.

| Option | Effect |
|---|---|
| `--import <raw>` | Refresh `captures/` from `<raw>/<device>/<lang>/<shot>.png` and drop unused ones |
| `--review <dir>` | Also write one contact strip per store and language |
| `--only <text>` | Build only outputs whose path contains the text |
| `--allow-missing` | Turn missing captures into warnings, for work in progress |

## Edit

- `copy.json`: headlines, support lines and alt text, with their line breaks. A slide's
  `tablet` block overrides its text on iPad, and its `play` block on Google Play.
- `layout.json`: canvas sizes, type sizes, grounds, crops and slide order. `field` and
  `padTop` continue the app's own flat ground around a capture that is set narrower or
  lower than its panel. `standIn` names a temporary capture that must not be uploaded.
- `template.html`: the one page every image is made from.

Colours come from `libs/brand` by name, and the type is the app's own Tajawal. Captures are
scaled and cropped, and nothing is drawn over them. If the interface changes, take new captures.
