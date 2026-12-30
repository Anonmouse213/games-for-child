"""Draw the picture for the games page:  python -I tools/cover.py

Animals in the woods, with a snail under the magnifying glass.
"""
from pathlib import Path

from PIL import Image, ImageDraw

GAME = Path(__file__).resolve().parent.parent
ART = GAME.parent / "colour-tile" / "img"
SIZE = 1800        # drawn at twice the final size

img = Image.new("RGB", (SIZE, SIZE), "#bfe6fb")
d = ImageDraw.Draw(img)
for box, colour in [((-500, 330, 1500, 2600), "#a5dc8a"), ((500, 260, 2700, 2600), "#a5dc8a"), ((-900, 900, 1500, 3000), "#92d077"),
                    ((500, 1010, 2900, 3000), "#81c468")]:
    d.ellipse(box, fill=colour)


def put(name, x, y, side):
    """Put a character with its middle at x, y."""
    c = Image.open(ART / f"c-{name}-hero.webp").convert("RGBA").resize((side, side), Image.LANCZOS)
    img.paste(c, (x - side // 2, y - side // 2), c)


for name, x, y, side in [("owl", 330, 350, 470), ("butterfly", 1430, 330, 400), ("fox", 300, 950, 470),
                         ("hedgehog", 390, 1510, 460), ("frog", 910, 240, 340)]:
    put(name, x, y, side)
x, y, r = 1080, 950, 500
d.line((x + 330, y + 330, x + 640, y + 640), fill="#1d2b53", width=150)
d.line((x + 430, y + 430, x + 625, y + 625), fill="#ff6f59", width=94)
d.ellipse((x - r, y - r, x + r, y + r), fill="#1d2b53")
d.ellipse((x - r + 62, y - r + 62, x + r - 62, y + r - 62), fill="#fff3b8")
put("snail", x, y, 690)

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
