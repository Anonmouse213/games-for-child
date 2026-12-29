"""Draw the app icons from the fox's own tiles:  python -I tools/icons.py"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

GAME = Path(__file__).resolve().parent.parent
fox = next(p for p in json.loads((GAME / "pictures.json").read_text(encoding="utf-8")) if p["id"] == "c-fox")
level = fox["levels"][0]
n, big = level["n"], 1024


def draw(margin):
    img = Image.new("RGB", (big, big), "#a9dfe4")
    d = ImageDraw.Draw(img)
    cell = (big - margin * 2) / n
    d.rectangle((margin - 6, margin - 6, big - margin + 6, big - margin + 6), fill="#ffffff")
    for i, c in enumerate(level["grid"]):
        x, y = margin + i % n * cell, margin + i // n * cell
        d.rectangle((x + 3, y + 3, x + cell - 3, y + cell - 3), fill="#" + level["pal"][int(c, 36)])
    return img


(GAME / "icons").mkdir(exist_ok=True)
for size in (180, 192, 512):
    draw(20).resize((size, size), Image.LANCZOS).save(GAME / "icons" / f"icon-{size}.png", optimize=True)
draw(130).resize((512, 512), Image.LANCZOS).save(GAME / "icons" / "icon-maskable-512.png", optimize=True)
