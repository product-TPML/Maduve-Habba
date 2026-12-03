# Maduve Habba rules

## Edit the source, then sync the single file

- Make every change in the source files first (`index.html`, `css/`, `js/`, `assets/`, `data/`).
- Then run `python build.py` to bring `dist/index.html` up to date, before calling the change done.
- Never edit `dist/index.html` by hand; the next build overwrites it.
- If the build fails, say so: `dist/index.html` is then out of date.
