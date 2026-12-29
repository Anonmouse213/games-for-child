"""Draw the picture for the games page:  python -I tools/cover.py

The fox, half finished and half still numbered tiles, above some paint colours.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAME = Path(__file__).resolve().parent.parent
INK, POOL = "#1d2b53", "#a9dfe4"
SIZE, CELL = 1200, 75
TOP_ROW, ROWS = 1, 13           # the part of the 16 by 16 picture that is shown
fox = next(p for p in json.loads((GAME / "pictures.json").read_text(encoding="utf-8")) if p["id"] == "c-fox")
level = fox["levels"][0]
n, pal = level["n"], ["#" + h for h in level["pal"]]
grid = [int(c, 36) for c in level["grid"]]
# How many tiles of each row are done, so the edge looks like colouring in progress.
DONE = [9, 9, 8, 9, 8, 8, 9, 8, 8, 9, 8, 9, 8]


def font(size):
    f = ImageFont.truetype(str(GAME / "fonts" / "grandstander.woff2"), size)
    f.set_variation_by_axes([800])
    return f


def mix(a, b, share):
    a, b = (tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in (a, b))
    return tuple(round(x + (y - x) * share) for x, y in zip(a, b))


scene = Image.open(GAME / "img" / "c-fox.webp").convert("RGBA")
hero = Image.open(GAME / "img" / "c-fox-hero.webp").convert("RGBA").resize(scene.size)
art = Image.alpha_composite(scene, hero).convert("RGB").resize((SIZE, SIZE), Image.LANCZOS)

img = Image.new("RGB", (SIZE, SIZE), POOL)
d = ImageDraw.Draw(img)
img.paste(art.crop((0, TOP_ROW * CELL, SIZE, (TOP_ROW + ROWS) * CELL)), (0, 0))
number = font(46)
for r in range(ROWS):
    for q in range(n):
        x, y, k = q * CELL, r * CELL, grid[(r + TOP_ROW) * n + q]
        if q < DONE[r] - 1:
            continue
        d.rectangle((x, y, x + CELL - 1, y + CELL - 1), fill="#c3d3de")
        box = (x + 2, y + 2, x + CELL - 3, y + CELL - 3)
        if q < DONE[r]:
            d.rectangle(box, fill=pal[k])
            d.rectangle((*box[:2], box[2], y + 8), fill=mix(pal[k], "#ffffff", .3))
        else:
            d.rectangle(box, fill=mix("#ffffff", pal[k], .34))
            d.text((x + CELL / 2, y + CELL / 2 + 4), str(k + 1), font=number, fill=INK, anchor="mm")

# Paint colours along the bottom.
tray = ROWS * CELL
d.rectangle((0, tray, SIZE, SIZE), fill=POOL)
order = sorted(set(grid), key=grid.count, reverse=True)[:6]
pot, gap = 160, 34
left = (SIZE - pot * len(order) - gap * (len(order) - 1)) / 2
for i, k in enumerate(sorted(order)):
    x, y = left + i * (pot + gap), tray + 28
    d.rounded_rectangle((x, y + 12, x + pot, y + pot + 12), 24, fill=mix(pal[k], INK, .35))
    d.rounded_rectangle((x, y, x + pot, y + pot), 24, fill=pal[k])
    light = sum(mix(pal[k], pal[k], 0)) > 330
    d.text((x + pot / 2, y + pot / 2 + 8), str(k + 1), font=font(96), fill=INK if light else "#ffffff", anchor="mm")

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
