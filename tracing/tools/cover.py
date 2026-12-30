"""Draw the picture for the games page:  python -I tools/cover.py

A big A, half traced in rainbow ink, with a 3 waiting next to it.
"""
from math import atan2, cos, dist, sin
from pathlib import Path

from PIL import Image, ImageDraw

GAME = Path(__file__).resolve().parent.parent
INK, LIT = "#1d2b53", "#ffd93b"
INKS = [(255, 111, 89), (255, 159, 46), (245, 196, 0), (79, 191, 107), (47, 168, 224), (138, 111, 232), (239, 111, 176)]
SIZE, SCALE, LINE = 1800, 9.3, 18      # drawn at twice the final size
LEFT, TOP = 165, 435

# The same shapes as A and 3 in js/glyphs.js.
A = [[(38, 0), (2, 100)], [(38, 0), (74, 100)], [(15, 64), (61, 64)]]
THREE = [(5, 14), (12, 4), (21, 0), (32, 0), (48, 0), (56, 10), (56, 23), (56, 38), (44, 47), (27, 47),
         (46, 47), (60, 57), (60, 73), (60, 90), (48, 100), (30, 100), (17, 100), (7, 95), (1, 85)]


def steps(line, gap=1.0):
    """Points the same distance apart along a line."""
    out, spare = [line[0]], 0
    for a, b in zip(line, line[1:]):
        length, at = dist(a, b), gap - spare
        while at <= length:
            out.append((a[0] + (b[0] - a[0]) * at / length, a[1] + (b[1] - a[1]) * at / length))
            at += gap
        spare = length - (at - gap)
    return out


def curve(points):
    out = [points[0]]
    for i in range(0, len(points) - 1, 3):
        a, b, c, d = points[i:i + 4]
        for n in range(1, 61):
            t, u = n / 60, 1 - n / 60
            out.append(tuple(u**3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t**3 * d[k] for k in (0, 1)))
    return steps(out)


def ink(distance):
    at = distance / 34
    a, b, part = INKS[int(at) % 7], INKS[(int(at) + 1) % 7], at % 1
    return tuple(round(x + (y - x) * part) for x, y in zip(a, b))


img = Image.new("RGB", (SIZE, SIZE), "#ffffff")
d = ImageDraw.Draw(img)


def disc(p, r, colour, right=0):
    x, y, r = LEFT + (p[0] + right) * SCALE, TOP + p[1] * SCALE, r * SCALE
    d.ellipse((x - r, y - r, x + r, y + r), fill=colour)


def rule(y, colour, dash=None):
    y = TOP + y * SCALE
    for x in range(0, SIZE, dash or SIZE):
        d.rectangle((x, y - 6, x + (dash // 2 if dash else SIZE), y + 6), fill=colour)


rule(-LINE / 2, "#c3dfe8")
rule(50, "#c3dfe8", 90)
rule(100 + LINE / 2, "#ff9d8c")

legs, three = [steps(leg) for leg in A], curve(THREE)
for r, colour in ((LINE / 2 + 1.7, "#a3c1cf"), (LINE / 2, "#eef5f8")):
    for leg in legs:
        for p in leg:
            disc(p, r, colour)
    for p in three:
        disc(p, r, colour, right=96)
for p in three[5::11]:
    disc(p, 1.9, "#7f9fb0", right=96)
for p in legs[2][24:-8:11]:
    disc(p, 1.9, "#7f9fb0")

reached = 62
for i, p in enumerate(legs[0] + legs[1][:reached]):
    disc(p, LINE / 2, ink(i))
for p in legs[1][reached + 21::11]:
    disc(p, 1.9, "#7f9fb0")

# The yellow spot, with an arrow the way the line goes.
spot, ahead = legs[1][reached], legs[1][reached + 5]
disc((spot[0] + .4, spot[1] + 2.4), 14.5, "#b9c4cf")
disc(spot, 14.5, INK)
disc(spot, 12.7, LIT)
turn = atan2(ahead[1] - spot[1], ahead[0] - spot[0])
for line in ([(-6.5, 0), (6.5, 0)], [(1.3, -5.2), (6.5, 0), (1.3, 5.2)]):
    for x, y in steps(line, .2):
        disc((spot[0] + x * cos(turn) - y * sin(turn), spot[1] + x * sin(turn) + y * cos(turn)), 1.5, INK)

img.resize((900, 900), Image.LANCZOS).save(GAME / "cover.webp", quality=88, method=6)
