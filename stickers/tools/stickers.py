"""Fetch the stickers that come from Microsoft's Fluent Emoji (MIT licence).

    python -I stickers/tools/stickers.py <work folder>

js/things.js lists them, as read('e', ...). Each is named as in the collection, in small letters
with - for spaces. This saves the ones not already in stickers/img, as e-<name>.webp.
"""
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

GAME = Path(__file__).parents[1]
REPO = "microsoft/fluentui-emoji"
AGENT = "tile-picture-finder/1.0 (hobby script)"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def plain(name):
    return unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower().replace(" ", "-")


def main():
    work = Path(sys.argv[1])
    work.mkdir(parents=True, exist_ok=True)
    things = (GAME / "js" / "things.js").read_text(encoding="utf-8")
    lists = [text for _, text in re.findall(r"read\('e', \d+, ([`'])(.*?)\1", things, re.S)]
    wanted = [item.split("=")[0].strip() for one in lists for item in one.split(",")]
    tree = json.loads(get(f"https://api.github.com/repos/{REPO}/git/trees/main?recursive=1"))
    # People come in several skin tones; "default" is the yellow one.
    paths = {plain(p["path"].split("/")[1]): p["path"] for p in tree["tree"] if p["path"].endswith(("_3d.png", "_3d_default.png"))}
    missing = [name for name in wanted if name not in paths]
    if missing:
        sys.exit("not in the collection: " + ", ".join(missing))

    def make(name):
        out = GAME / "img" / f"e-{name}.webp"
        if out.exists():
            return
        source = work / f"{name}.png"
        if not source.exists():
            source.write_bytes(get(f"https://raw.githubusercontent.com/{REPO}/main/" + urllib.parse.quote(paths[name])))
        art = Image.open(source).convert("RGBA")
        art = art.crop(art.getbbox())
        # The same margins as Colour Tile's characters, without enlarging the picture.
        side = round(max(art.size) / .89)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        tall = art.height > .75 * side
        square.paste(art, ((side - art.width) // 2, round(.956 * side) - art.height if tall else round(.547 * side) - art.height // 2))
        square.save(out, quality=88, method=6)

    with ThreadPoolExecutor(6) as pool:
        list(pool.map(make, wanted))
    print(len(wanted), "stickers")


if __name__ == "__main__":
    main()
