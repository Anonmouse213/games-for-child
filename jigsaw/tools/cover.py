"""Draw the picture for the games page:  python -I tools/cover.py

The panda as a nine-piece jigsaw, with the last piece about to go in.
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

GAME = Path(__file__).resolve().parent.parent
ART = GAME.parent / "colour-tile" / "img"
INK, POOL = "#1d2b53", "#a9dfe4"
SIZE, N, EDGE = 1800, 3, 60         # drawn at twice the final size
CELL = (SIZE - 2 * EDGE) // N
LAST = (2, 2)                       # row and column of the loose piece
# Which way each knob points: under rows 0 and 1, then right of columns 0 and 1.
ACROSS = [[1, -1, 1], [-1, 1, -1]]
DOWN = [[1, -1, 1], [-1, 1, -1]]
KNOB = [(0, 0), (.2, 0), (.5, -.1), (.4, .1), (.3, .3), (.7, .3), (.6, .1), (.5, -.1), (.8, 0), (1, 0)]


def side(way):
    points = []
    for i in (0, 3, 6):
        a, b, c, d = KNOB[i:i + 4]
        for step in range(41):
            t = step / 40
            u = 1 - t
            along, out = (u**3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t**3 * d[k] for k in (0, 1))
            points.append((along, out * way))
    return points


def outline(r, c):
    level = lambda row: [(c + a, row + o) for a, o in (side(ACROSS[row - 1][c]) if 0 < row < N else [(0, 0), (1, 0)])]
    upright = lambda col: [(col + o, r + a) for a, o in (side(DOWN[col - 1][r]) if 0 < col < N else [(0, 0), (1, 0)])]
    line = level(r) + upright(c + 1) + level(r + 1)[::-1] + upright(c)[::-1]
    return [(EDGE + x * CELL, EDGE + y * CELL) for x, y in line]


def mask(r, c):
    m = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(m).polygon(outline(r, c), fill=255)
    return m


def tint(target, where, colour, strength):
    target.paste(Image.new("RGB", target.size, colour), (0, 0), where.point(lambda v: int(v * strength)))


scene = Image.open(ART / "c-panda.webp").convert("RGBA")
hero = Image.open(ART / "c-panda-hero.webp").convert("RGBA").resize(scene.size)
picture = Image.alpha_composite(scene, hero).convert("RGB").resize((CELL * N, CELL * N), Image.LANCZOS)
art = Image.new("RGB", (SIZE, SIZE), POOL)
art.paste(picture, (EDGE, EDGE))

# Every piece gets a light top edge, a dark bottom edge and a thin outline.
cut = art.copy()
for r in range(N):
    for c in range(N):
        m = mask(r, c)
        tint(cut, ImageChops.subtract(m, ImageChops.offset(m, 9, 9)), "#ffffff", .5)
        tint(cut, ImageChops.subtract(m, ImageChops.offset(m, -9, -9)), INK, .28)
        ImageDraw.Draw(cut).line(outline(r, c), fill=INK, width=5, joint="curve")

img = cut.copy()
hole = mask(*LAST)
img.paste(Image.blend(Image.new("RGB", img.size, "#fbfdff"), art, .18), (0, 0), hole)
shade = ImageChops.subtract(hole, ImageChops.offset(hole, 14, 18)).filter(ImageFilter.GaussianBlur(5))
tint(img, ImageChops.multiply(shade, hole), INK, .4)
ImageDraw.Draw(img).line(outline(*LAST), fill=INK, width=6, joint="curve")

# The loose piece, tilted and lifted off the board.
middle = tuple(EDGE + (k + .5) * CELL for k in (LAST[1], LAST[0]))
turn = dict(angle=-13, center=middle, translate=(-95, -120), resample=Image.BICUBIC)
piece, shape = cut.rotate(**turn), hole.rotate(**turn)
shadow = ImageChops.offset(shape, 26, 40).filter(ImageFilter.GaussianBlur(20))
tint(img, shadow, INK, .5)
rim = shape.filter(ImageFilter.MaxFilter(15))
img.paste(Image.new("RGB", img.size, "#ffffff"), (0, 0), rim)
img.paste(piece, (0, 0), shape)

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
