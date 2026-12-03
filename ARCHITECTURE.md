# Architecture

A static home page for Prajavani's Maduve Habba section: plain HTML, CSS and JavaScript, with no build step needed to run it. Not live yet. See `README.md` for preview and editing steps.

## Flow

1. A small script in the `index.html` head adds `is-veiled` to `<html>` if the cloth should play. This stops the couple flashing up first. A 4-second timer removes the class if the main scripts never load.
2. `js/config.js` sets `window.MH_CONFIG` (API path, image host, sponsor).
3. `js/stories.js` fills the sponsor slots, then loads each `[data-collection]` section on its own, so one failure does not affect the others.
4. When a section's stories are on the page, `stories.js` fires `mh:stories` on it. `js/collections.js` listens and adds that section's interaction.
5. `js/menu.js` runs the menu, and `js/antarapata.js` runs the cloth.

The scripts load with `defer`, in this order: `config`, `menu`, `collections`, `stories`, `antarapata`. `collections.js` must load before `stories.js` so it does not miss the event. `menu.js` is independent. `antarapata.js` only reads the sponsor from `config.js`.

## Stories

- Request: `GET /maduvehabba/api/v1/collections/{slug}?limit={n}&fields=...`. `fields` leaves out the article bodies.
- Four collections, requested separately: `bride`, `bridegroom`, `the-wedding-experience`, `the-wedding-shopping`. The CMS `home` collection does not include `bride`.
- The API sends no CORS headers, so production must be same-origin on `www.prajavani.net`. `serve.py` proxies collection requests for local preview only.
- API text is added with `textContent`. Story links must point to Prajavani and are changed to `https`; anything else falls back to the story slug.
- Images come from `media.assettype.com` with `srcset`. Crops use the CMS focus point when there is one.
- **Fallback:** if the live request fails (network error, 10-second timeout, HTTP error or invalid JSON), that section loads `data/{slug}.json` and logs a warning. On `*.github.io` (`savedOnly` in `config.js`), it goes straight to the saved file. A successful but empty live response is kept.
- `snapshot.py` writes `data/`. It reads the slugs, limits and fields from the page code, and changes nothing unless every collection returns stories. The files have the same shape as the API response, so both use the same code. They are only as recent as the last run.
- If the saved file fails too, the section shows a retry button, which tries the live API first again (except on GitHub Pages). An empty section is hidden, unless it has a sponsor; then only its story list is removed.

API details are in the shared `api docs` repo, in `quintype-qt-website-api.md`.

## Single-file build (`build.py`)

The source stays buildless; `build.py` is an optional step that writes `dist/index.html`. It inlines the CSS, scripts, `assets/`, the Google Font and the favicon, and sets `window.MH_INLINE` to the saved stories. `stories.js` uses it in place of `data/` for the fallback. Story photos are not embedded; they load from `media.assettype.com` as usual. Opened as `file:`, it skips the live API. Responsive `srcset` is dropped for the embedded artwork. Nothing is written if a download or an expected tag is missing.

## Cloth (`js/antarapata.js`)

- **Simulation:** Verlet, in fixed 1/60 s steps. Starting lengths come from the folded shape, so the folds hold.
- **Drawing:** WebGL 1. Two textures are drawn on a 2D canvas: the silk colour, and a mask for the gold thread.
- **Akshate:** a separate 2D canvas.
- **Lifecycle:** animation stops and listeners are removed once the cloth has fallen. A width change or a lost WebGL context ends it early. `sessionStorage` key `mh-unveiled` stops it replaying automatically in the same tab.
- **Fallback:** the couple is always underneath, so any failure shows the plain hero.

## Menu (`js/menu.js`)

A silk panel drawn in CSS sits behind the links. The script finds the current section on scroll and sets `aria-current` on its link. The panel goes behind the link being pointed at or, if there is none, the current one. Its two edges move at different speeds, so it stretches as it slides. It rolls up when no section is current.

## Collections (`js/collections.js`)

- **Bangles:** one number, `pos`, says which story is in the middle, and every transform is worked out from it in the same frame. Native scrolling is not used: the browser moves it out of step with scripts, which made the bangles shake. Before the script runs, the row is a plain scroll-snap list. `pos` follows its goal on an exact critically damped spring, so it keeps its speed when the goal changes. Each photo has two bangles. The green one turns by distance over radius, added up as its size changes, so it rolls without slipping. The red one follows it on a looser spring, so it starts late, overshoots and settles. Each bangle is its own layer, drawn once and only rotated. Pointer events handle drags and swipes (`touch-action: pan-y pinch-zoom` leaves vertical scrolling to the browser), and a drag never opens a story.
- **Pleats:** one open at a time, using CSS `flex-grow`.
- **Garland:** an SVG path, never added to the page, is measured from the photo positions, and flowers are placed along it. It stays in the gutter (desktop) or side margins (phone), clear of headlines. The path only moves down, so flowers can appear in order on scroll. They stay once shown. It is rebuilt when the list changes size.
- **Jewellery box:** CSS 3D. Open is the default state; the script adds `is-closed`, so the stories stay visible if it fails. The lid hinges at the side on desktop and at the top on phones. The first tap on a closed box only opens it.

## Layout

`css/style.css` has one block per section. Phone and tablet rules start at 899px. `--top-h` is the sticky header height; the hero height and anchor offsets use it. The font is Anek Kannada, from Google Fonts.

## Sponsor

One `sponsor` object in `js/config.js` fills three placements: the header, the curtain and the inside of the box lid. The curtain logo is drawn into the cloth texture on a cream panel, so it is not a link; the header logo stays visible and clickable above it. If the curtain image fails to load, the curtain plays without it. `null` hides all three, and the lid shows the emblem. Sponsor artwork is never cropped. Links use `rel="sponsored noopener"`. The current values are last season's (GRT Brides) and need confirming before launch.

## Not included yet

Quintype integration, server-rendered story links, analytics, ad tags, social sharing tags, site search and the About Us link.
