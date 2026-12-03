# Maduve Habba home page

New home page for https://www.prajavani.net/maduvehabba. Plain HTML, CSS and JavaScript, with no build step.

## Preview

    python serve.py

Open http://localhost:8090. Opening `index.html` directly will not load stories: the Quintype API sends no CORS headers, so `serve.py` proxies it. In production the page must be served from `www.prajavani.net`.

## Files

| File | Purpose |
|---|---|
| `js/config.js` | Sponsor, API and image settings |
| `js/stories.js` | Loads and renders the four collections and the sponsor |
| `js/collections.js` | Bangles, pleats, garland and jewellery box |
| `js/menu.js` | The silk panel behind the current menu item |
| `js/antarapata.js` | The cloth: simulation, WebGL drawing, rice shower |
| `css/style.css` | Layouts; colours are at the top |
| `assets/` | Logo artwork (from the logo PDF), portraits and sponsor artwork |
| `data/` | Saved stories, used when the API cannot be reached |
| `snapshot.py` | Refreshes the saved stories |
| `build.py` | Builds the single-file `dist/index.html` |
| `serve.py` | Local preview only, not for production |

## Single-file build

    python build.py

Writes `dist/index.html` (not committed), which opens without a server: CSS, scripts, artwork, font and saved stories are all inside it. Story photos still load from Quintype. Served over http(s), it still asks the live API first. Run `python snapshot.py` first for newer saved stories. Story and sponsor links still go to the web.

## Saved stories (GitHub Pages)

Preview: https://product-tpml.github.io/Maduve-Habba/

The API blocks other sites, so GitHub Pages shows the stories saved in `data/`. Everywhere else, the saved stories are used only if the live API fails. They do not update by themselves. To refresh them:

    python snapshot.py

Then commit and push `data/`. Run it again after changing a collection or `data-limit` in `index.html`, or `FIELDS` in `js/stories.js`. Only the story text and links are saved; photos still load from Quintype.

## Stories

Each section in `index.html` has `data-collection` (the Quintype slug) and `data-limit`.

| Section | Slug | Stories |
|---|---|---|
| ವಧು | `bride` | 6 |
| ವರ | `bridegroom` | 6 |
| ಮದುವೆ ಅನುಭೂತಿ | `the-wedding-experience` | 7 |
| ಮದುವೆಯ ಶೋಕೇಸ್ | `the-wedding-shopping` | 4 |

Order follows the CMS. The `home` collection is not used because it does not include `bride`.

## Sponsor

The sponsor appears in the header, on the opening curtain and inside the jewellery box lid. Edit `sponsor` in `js/config.js`, or set it to `null` to remove them all (the lid then shows the Maduve Habba emblem). Panel artwork should be 4:5. Curtain artwork should be transparent and include "Powered by". The current values are last season's (GRT Brides).

## Interactions

| Part | Behaviour |
|---|---|
| Menu | A silk panel unrolls behind the current section's link and slides between links |
| ವಧು | Each photo has a green and a red bangle that turn separately. Swipe, drag, or use the side buttons or keyboard |
| ವರ | Pleats open on hover or focus; swipe on phones |
| ಮದುವೆ ಅನುಭೂತಿ | A garland strings itself from photo to photo on scroll |
| ಮದುವೆಯ ಶೋಕೇಸ್ | The jewellery box opens on scroll, tap or focus. Designed for four stories |

With reduced motion, everything shows in its finished state.

## The cloth

- It drops on a tap, click, drag, scroll or keyboard focus, or after 7 seconds.
- It plays once per browser tab session. A button replays it.
- It is skipped for reduced motion, when WebGL is unavailable, and for links with a `#section`.
