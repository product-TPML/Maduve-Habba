# Architecture

A static home page for Prajavani's Maduve Habba section: plain HTML, CSS and JavaScript, with no build step. Not live yet. See `README.md` for preview and editing steps.

## Flow

1. A small script in the `index.html` head adds `is-veiled` to `<html>` if the cloth should play. This stops the couple flashing up first. A 4-second timer removes the class if the main scripts never load.
2. `js/config.js` sets `window.MH_CONFIG` (API path, image host, sponsor).
3. `js/stories.js` fills the sponsor slots, then loads each `[data-collection]` section on its own, so one failure does not affect the others.
4. `js/antarapata.js` runs the cloth.

The scripts load with `defer`, in that order. `antarapata.js` does not depend on the other two.

## Stories

- Request: `GET /maduvehabba/api/v1/collections/{slug}?limit={n}&fields=...`. `fields` leaves out the article bodies.
- Four collections, requested separately: `bride`, `bridegroom`, `the-wedding-experience`, `the-wedding-shopping`. The CMS `home` collection does not include `bride`.
- The API sends no CORS headers, so production must be same-origin on `www.prajavani.net`. `serve.py` proxies collection requests for local preview only.
- API text is added with `textContent`. Story links must point to Prajavani and are changed to `https`; anything else falls back to the story slug.
- Images come from `media.assettype.com` with `srcset`. Crops use the CMS focus point when there is one.
- Requests time out after 10 seconds and show a retry button. An empty section is hidden, unless it has a sponsor; then only its story list is removed.

API details are in the shared `api docs` repo, in `quintype-qt-website-api.md`.

## Cloth (`js/antarapata.js`)

- **Simulation:** Verlet, in fixed 1/60 s steps. Starting lengths come from the folded shape, so the folds hold.
- **Drawing:** WebGL 1. Two textures are drawn on a 2D canvas: the silk colour, and a mask for the gold thread.
- **Akshate:** a separate 2D canvas.
- **Lifecycle:** animation stops and listeners are removed once the cloth has fallen. A width change or a lost WebGL context ends it early. `sessionStorage` key `mh-unveiled` stops it replaying automatically in the same tab.
- **Fallback:** the couple is always underneath, so any failure shows the plain hero.

## Layout

`css/style.css` has one block per section. Phone and tablet rules start at 899px. `--top-h` is the sticky header height; the hero height and anchor offsets use it. The font is Anek Kannada, from Google Fonts.

## Sponsor

One `sponsor` object in `js/config.js` fills two slots, header and showcase panel. `null` hides both. Links use `rel="sponsored noopener"`. The current values are last season's (GRT Brides) and need confirming before launch.

## Not included yet

Quintype integration, server-rendered story links, analytics, ad tags, social sharing tags, site search and the About Us link.
