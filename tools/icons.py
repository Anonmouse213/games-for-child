"""Draw the My Games app icons:  python -I tools/icons.py"""
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
BIG, INK = 1024, "#1d2b53"


def draw(margin):
    """Four glazed tiles with a smiling star in the middle."""
    img = Image.new("RGB", (BIG, BIG), "#a9dfe4")
    d = ImageDraw.Draw(img)
    room = BIG - margin * 2
    gap = room * .045
    side = (room - gap) / 2
    for i, (face, lip) in enumerate((("#ff6f59", "#c94634"), ("#7cc4f5", "#4d93c4"), ("#8fd694", "#5da563"), ("#c9a6f2", "#9774c4"))):
        x, y = margin + i % 2 * (side + gap), margin + i // 2 * (side + gap)
        d.rounded_rectangle((x, y, x + side, y + side), side * .13, fill=lip)
        d.rounded_rectangle((x, y, x + side, y + side * .93), side * .13, fill=face)
    c, r = BIG / 2, room * .37

    def star(radius, colour, width):
        points = []
        for k in range(10):
            reach = radius * (1 if k % 2 == 0 else .56)
            points.append((c + reach * sin(k * pi / 5), c + room * .015 - reach * cos(k * pi / 5)))
        d.polygon(points, fill=colour)
        for a, b in zip(points, points[1:] + points[:1]):
            d.line((a, b), fill=colour, width=width)
        for x, y in points:
            d.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=colour)

    star(r, INK, round(room * .1))
    star(r, "#ffd93b", round(room * .05))
    e = room * .034
    for x in (c - room * .085, c + room * .085):
        d.ellipse((x - e, c - e * 1.6, x + e, c + e * 1.2), fill=INK)
    d.arc((c - room * .085, c - room * .02, c + room * .085, c + room * .12), 20, 160, fill=INK, width=round(room * .028))
    return img


OUT.mkdir(exist_ok=True)
for size in (180, 192, 512):
    draw(50).resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png", optimize=True)
draw(150).resize((512, 512), Image.LANCZOS).save(OUT / "icon-maskable-512.png", optimize=True)
