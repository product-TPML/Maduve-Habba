"""Build the whole page into one self-contained file: dist/index.html.

Run:  python build.py   (run snapshot.py first if the saved stories are old)

Inlined: CSS, scripts, artwork, the font, the favicon and the saved stories.
Story photos keep their original links. The page still asks the live API for
stories when it is served over http(s).
The build needs the internet. Nothing is written if anything fails to load.
"""
import base64
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.join(ROOT, "dist", "index.html")
# Google Fonts only returns woff2 to a browser it recognises.
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
TYPES = {".webp": "image/webp"}


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as file:
        return file.read()


def download(url):
    headers = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as response:
            return response.read(), response.headers.get_content_type()
    except OSError as error:
        sys.exit(f"{url}: {error}. Nothing was written.")


def data_uri(body, content_type):
    return f"data:{content_type};base64,{base64.b64encode(body).decode('ascii')}"


def asset_uri(path):
    with open(os.path.join(ROOT, path), "rb") as file:
        return data_uri(file.read(), TYPES[os.path.splitext(path)[1]])


def must_replace(text, pattern, replacement, what):
    """Replace every match, and stop if the page no longer looks as expected."""
    result, count = re.subn(pattern, lambda match: replacement, text)
    if not count:
        sys.exit(f"Could not find {what}. Nothing was written.")
    return result


def font_css(url):
    css = download(url)[0].decode("utf-8")
    return re.sub(r"url\((https://[^)]+)\)", lambda m: f"url({data_uri(download(m[1])[0], 'font/woff2')})", css)


def style_css():
    css = read("css/style.css")
    # Each image is stored once in a variable, however often the CSS uses it.
    variables = {}

    def use_variable(match):
        name = "--inline-" + os.path.splitext(os.path.basename(match[1]))[0]
        variables[name] = f"url({asset_uri(match[1])})"
        return f"var({name})"

    css = re.sub(r"url\([\"']?\.\./(assets/[^)\"']+)[\"']?\)", use_variable, css)
    if variables:
        css = ":root {" + "".join(f"{k}: {v};" for k, v in variables.items()) + "}\n" + css
    return css


def saved_stories(html):
    stories = {}
    for slug in re.findall(r'data-collection="([^"]+)"', html):
        stories[slug] = json.loads(read(f"data/{slug}.json"))
        print(f"{slug}: {len(stories[slug]['items'])} stories")
    return {"stories": stories}


def script(code):
    # "</script" inside the code would end the tag early.
    return "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>"


def main():
    html = read("index.html")
    inline = saved_stories(html)

    # Fonts and the stylesheet.
    html = re.sub(r"[ \t]*<link rel=\"preconnect\"[^>]*>\n", "", html)
    fonts = re.search(r'<link rel="stylesheet" href="(https://fonts\.googleapis\.com/[^"]+)">', html)
    if not fonts:
        sys.exit("Could not find the font link. Nothing was written.")
    html = html.replace(fonts[0], f"<style>\n{font_css(fonts[1])}</style>")
    html = must_replace(html, r'<link rel="stylesheet" href="css/style\.css">',
                        f"<style>\n{style_css()}</style>", "the stylesheet link")

    icon = re.search(r'<link rel="icon" href="(https://[^"]+)">', html)
    if icon:
        html = html.replace(icon[1], data_uri(*download(icon[1])))

    # One file holds one size of each picture, so the responsive sources go.
    html = re.sub(r'\s+(?:srcset|sizes)="[^"]*"', "", html)
    html = re.sub(r'src="(assets/[^"]+)"', lambda m: f'src="{asset_uri(m[1])}"', html)

    # Scripts, in page order. They sit at the end of <body>, so `defer` is not needed.
    tags = re.findall(r'[ \t]*<script src="(js/[^"]+)" defer></script>\n', html)
    if not tags:
        sys.exit("No scripts found in index.html. Nothing was written.")
    data = json.dumps(inline, ensure_ascii=False, separators=(",", ":"))
    code = [script(f"window.MH_INLINE = {data};")]
    for path in tags:
        js = re.sub(r"'(assets/[^']+)'", lambda m: f"'{asset_uri(m[1])}'", read(path))
        code.append(script(js))
    html = re.sub(r'[ \t]*<script src="js/[^"]+" defer></script>\n', "", html)
    html = must_replace(html, r"</body>", "\n".join(code) + "\n</body>", "</body>")

    leftover = re.search(r"""(?:src=|href=|url\()["']?(?:\.\./)?(?:assets|css|js)/""", html)
    if leftover:
        sys.exit(f"A local file is still referenced: {leftover[0]}. Nothing was written.")

    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT + ".tmp", "w", encoding="utf-8", newline="\n") as file:
        file.write(html)
    os.replace(OUTPUT + ".tmp", OUTPUT)
    print(f"{OUTPUT}: {os.path.getsize(OUTPUT) / 1_000_000:.1f} MB")


if __name__ == "__main__":
    main()
