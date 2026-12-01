"""Save a copy of the stories, for when the Quintype API cannot be reached.

GitHub Pages always uses this copy, because the API blocks other sites.
Run:  python snapshot.py   then commit the data folder.

The collections, limits and fields are read from index.html and js/stories.js,
so the copy matches what the page asks for. Nothing is written unless every
collection loads and has stories.
"""
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
API = "https://www.prajavani.net/maduvehabba/api/v1/collections"
IMAGE_KEYS = ("width", "height", "focus-point")


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as file:
        return file.read()


def fetch(slug, limit, fields):
    request = urllib.request.Request(
        f"{API}/{slug}?limit={limit}&fields={fields}", headers={"User-Agent": "Mozilla/5.0"}
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        data = json.load(response)
    items = []
    for item in data.get("items") or []:
        story = item.get("story") or {}
        if item.get("type") != "story" or not story.get("headline"):
            continue
        kept = {key: story[key] for key in fields.split(",") if story.get(key) is not None}
        image = kept.get("hero-image-metadata")
        if image:
            kept["hero-image-metadata"] = {k: image[k] for k in IMAGE_KEYS if image.get(k) is not None}
        items.append({"type": "story", "story": kept})
    if not items:
        raise ValueError("no stories came back")
    return {"slug": slug, "items": items}


def main():
    fields = re.search(r"const FIELDS = '([^']+)'", read("js/stories.js")).group(1)
    sections = re.findall(r'data-collection="([^"]+)" data-limit="(\d+)"', read("index.html"))
    if not sections:
        sys.exit("No collections found in index.html. Nothing was changed.")

    copies = {}
    for slug, limit in sections:
        try:
            copies[slug] = fetch(slug, limit, fields)
        except (OSError, ValueError) as error:
            sys.exit(f"{slug}: {error}. Nothing was changed.")

    folder = os.path.join(ROOT, "data")
    os.makedirs(folder, exist_ok=True)
    for slug, copy in copies.items():
        path = os.path.join(folder, f"{slug}.json")
        with open(path + ".tmp", "w", encoding="utf-8", newline="\n") as file:
            json.dump(copy, file, ensure_ascii=False, indent=1)
            file.write("\n")
        os.replace(path + ".tmp", path)
        print(f"{slug}: {len(copy['items'])} stories")


if __name__ == "__main__":
    main()
