"""Draw the picture for the games page:  python -I tools/cover.py

A duck, with most of its dots joined.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAME = Path(__file__).resolve().parent.parent
INK, POOL, LINE, CORAL, LIT = "#1d2b53", "#a9dfe4", "#c3eaed", "#ff6f59", "#ffd93b"
SIZE, EDGE, JOINED = 1800, 110, 16      # drawn at twice the final size
SCALE = (SIZE - 2 * EDGE) / 1000

duck = next(p for p in json.loads((GAME / "pictures.json").read_text(encoding="utf8")) if p["id"] == "c-duck")
path = [(EDGE + x * SCALE, EDGE - 10 + y * SCALE) for x, y in zip(duck["path"][::2], duck["path"][1::2])]
font = ImageFont.truetype(str(GAME.parent / "colour-tile" / "fonts" / "grandstander.woff2"), 104)
font.set_variation_by_axes([700])

img = Image.new("RGB", (SIZE, SIZE), POOL)
d = ImageDraw.Draw(img)
for at in range(0, SIZE, 200):
    d.rectangle((at, 0, at + 11, SIZE), fill=LINE)
    d.rectangle((0, at, SIZE, at + 11), fill=LINE)
d.rounded_rectangle((70, 90, SIZE - 70, SIZE - 50), 80, fill="#86bcc6")
d.rounded_rectangle((70, 60, SIZE - 70, SIZE - 80), 80, fill="#ffffff")


def spot(at, r, colour):
    d.ellipse((at[0] - r, at[1] - r, at[0] + r, at[1] + r), fill=colour)


for a, b in zip(path[:duck["dots"][JOINED - 1]], path[1:]):
    for n in range(12):
        spot((a[0] + (b[0] - a[0]) * n / 12, a[1] + (b[1] - a[1]) * n / 12), 22, CORAL)
for k, at in enumerate(duck["dots"]):
    if k < JOINED:
        spot(path[at], 42, CORAL)
        continue
    if k == JOINED:
        spot(path[at], 128, "#ffec9d")
    spot(path[at], 90, LIT if k == JOINED else INK)
    d.text((path[at][0], path[at][1] + 5), str(k + 1), font=font, fill=INK if k == JOINED else "#ffffff", anchor="mm")

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
