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
| `serve.py` | Local preview only, not for production |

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
