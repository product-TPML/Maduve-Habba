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

Edit `sponsor` in `js/config.js`, or set it to `null` to remove both placements. The current values are last season's (GRT Brides).

## The cloth

- It drops on a tap, click, drag, scroll or keyboard focus, or after 7 seconds.
- It plays once per browser tab session. A button replays it.
- It is skipped for reduced motion, when WebGL is unavailable, and for links with a `#section`.
