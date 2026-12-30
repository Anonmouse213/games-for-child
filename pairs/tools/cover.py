"""Draw the picture for the games page:  python -I tools/cover.py

Nine cards, with two frogs and a capital and small A turned up.
"""
from pathlib import Path

from PIL import Image, ImageDraw

GAME = Path(__file__).resolve().parent.parent
ART = GAME.parent / "colour-tile" / "img"
INK, POOL, LINE = "#1d2b53", "#a9dfe4", "#c3eaed"
SIZE, CARD, GAP = 1800, 510, 64         # drawn at twice the final size
EDGE = (SIZE - 3 * CARD - 2 * GAP) // 2
BACKS = [("#ff8d7a", "#c9604f"), ("#7cc3f5", "#4a8fc0"), ("#8fdc9b", "#57a866"), ("#ffd93b", "#c99a00"), ("#c3a6f5", "#8d6fc4")]
CARDS = ["frog", 1, "A", 3, 0, 2, "a", 4, "frog"]
STAR = [(12, 2.8), (14.8, 8.7), (21.2, 9.6), (16.5, 14.1), (17.7, 20.5), (12, 17.4), (6.3, 20.5), (7.5, 14.1), (2.8, 9.6), (9.2, 8.7)]

# The same shapes as A and a in tracing/js/glyphs.js. Each curve is a start, two handles and an end.
SHAPES = {
    "A": [[(38, 0), (38, 0), (2, 100), (2, 100)], [(38, 0), (38, 0), (74, 100), (74, 100)], [(15, 64), (15, 64), (61, 64), (61, 64)]],
    "a": [[(50, 66), (46, 55), (38, 50), (28, 50)], [(28, 50), (12, 50), (2, 60), (2, 75)], [(2, 75), (2, 90), (12, 100), (28, 100)],
          [(28, 100), (42, 100), (50, 90), (50, 75)], [(50, 50), (50, 50), (50, 100), (50, 100)]],
}

img = Image.new("RGB", (SIZE, SIZE), POOL)
d = ImageDraw.Draw(img)
for at in range(0, SIZE, 200):
    d.rectangle((at, 0, at + 11, SIZE), fill=LINE)
    d.rectangle((0, at, SIZE, at + 11), fill=LINE)


def letter(shape, x, y, scale=3.3, line=13):
    """The letter in the middle of its card, on writing lines."""
    across = [p[0] for curve in shape for p in curve]
    left = x + CARD / 2 - (min(across) + max(across)) / 2 * scale
    top = y + 78
    for height, colour in ((50 - line / 2, "#cfe5ec"), (100 + line / 2, "#ff9d8c")):
        d.rectangle((x, top + height * scale - 4, x + CARD, top + height * scale + 4), fill=colour)
    for a, b, c, e in shape:
        for n in range(201):
            t, u = n / 200, 1 - n / 200
            px, py = (u**3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t**3 * e[k] for k in (0, 1))
            px, py, r = left + px * scale, top + py * scale, line * scale / 2
            d.ellipse((px - r, py - r, px + r, py + r), fill=INK)


for i, card in enumerate(CARDS):
    x, y = EDGE + i % 3 * (CARD + GAP), EDGE - 12 + i // 3 * (CARD + GAP)
    back, lip = BACKS[card] if isinstance(card, int) else ("#ffffff", "#86bcc6")
    d.rounded_rectangle((x, y + 26, x + CARD, y + CARD + 26), 66, fill=lip)
    d.rounded_rectangle((x, y, x + CARD, y + CARD), 66, fill=back)
    if isinstance(card, int):
        pale = tuple((int(back[k:k + 2], 16) + 255) // 2 for k in (1, 3, 5))
        d.polygon([(x + CARD / 2 + (a - 12) * 13, y + CARD / 2 + (b - 12) * 13) for a, b in STAR], fill=pale)
    elif card in SHAPES:
        letter(SHAPES[card], x, y)
    else:
        art = Image.open(ART / f"c-{card}-hero.webp").convert("RGBA").resize((460, 460), Image.LANCZOS)
        img.paste(art, (x + 25, y + 25), art)

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
