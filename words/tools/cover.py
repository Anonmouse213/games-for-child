"""Draw the picture for the games page:  python -I tools/cover.py

A fox, with its last letter on the way in.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAME = Path(__file__).resolve().parent.parent
SHARED = GAME.parent / "colour-tile"
INK, POOL, LINE = "#1d2b53", "#a9dfe4", "#c3eaed"
SIZE, SIDE, HIGH, GAP, TOP = 1800, 440, 480, 70, 1180        # drawn at twice the final size
font = ImageFont.truetype(str(SHARED / "fonts" / "grandstander.woff2"), 350)
font.set_variation_by_axes([700])

img = Image.new("RGB", (SIZE, SIZE), POOL)
d = ImageDraw.Draw(img)
for at in range(0, SIZE, 200):
    d.rectangle((at, 0, at + 11, SIZE), fill=LINE)
    d.rectangle((0, at, SIZE, at + 11), fill=LINE)
fox = Image.open(SHARED / "img" / "c-fox-hero.webp").convert("RGBA").resize((1080, 1080), Image.LANCZOS)
img.paste(fox, ((SIZE - 1080) // 2, 40), fox)


def tile(letter, colour, lip):
    """A letter tile on its own see-through picture."""
    t = Image.new("RGBA", (SIDE + 40, HIGH + 80))
    td = ImageDraw.Draw(t)
    td.rounded_rectangle((20, 50, SIDE + 20, HIGH + 50), 62, fill=lip)
    td.rounded_rectangle((20, 20, SIDE + 20, HIGH + 20), 62, fill=colour)
    td.text((SIDE / 2 + 20, HIGH * .74), letter, font=font, fill=INK, anchor="ms")
    return t


left = (SIZE - 3 * SIDE - 2 * GAP) // 2
for i, letter in enumerate("fo"):
    t = tile(letter, "#ffd93b", "#c99a00")
    img.paste(t, (left + i * (SIDE + GAP) - 20, TOP - 20), t)
x = left + 2 * (SIDE + GAP)
d.rounded_rectangle((x, TOP, x + SIDE, TOP + HIGH), 62, fill="#ffffff", outline="#86bcc6", width=18)
t = tile("x", "#ffffff", "#86bcc6").rotate(-12, Image.BICUBIC, expand=True)
img.paste(t, (x - 10, TOP - 330), t)

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
