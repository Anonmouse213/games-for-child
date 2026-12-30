"""Turn Colour Tile's characters into dot-to-dot puzzles:  python -I tools/outlines.py [REVIEW]

Writes pictures.json: each outline, where its dots go along it, and where the character sits.
Takes about half a minute. Give a folder outside the repo as REVIEW to get a sheet of every
puzzle, and look at it: some characters make a poor outline and belong in SKIP.

Everything is measured on a page 1000 wide and 1000 high.
"""
import json
import math
import random
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

GAME = Path(__file__).resolve().parent.parent
ART = GAME.parent / "colour-tile"
# Plain circles, tangles, and bears with the same outline as the panda.
SKIP = {"c-alien", "c-full-moon-face", "c-dragon", "c-dragon-face", "c-bear", "c-polar-bear"}
# Easiest outlines first. r is the size of a dot; no two dots may be closer than `apart`.
SETS = [("ten", 10, 54, 135), ("twenty", 20, 44, 100), ("capitals", 26, 40, 88), ("small", 26, 40, 88)]
EDGE = 62       # room for the dots around the outline
POINTS = 240    # places along the outline where a dot could go
GRID = 320


def outline(pic):
    """The outside edge of the character, clockwise, and the character's box on the page."""
    alpha = Image.open(ART / "img" / f"{pic}-hero.webp").convert("RGBA").getchannel("A").resize((GRID, GRID), Image.LANCZOS)
    mask = Image.new("L", (GRID + 40, GRID + 40))
    mask.paste(alpha.point(lambda a: 255 if a > 110 else 0), (20, 20))
    # Close thin gaps, take off whiskers, and round the corners a little.
    mask = mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(11)).filter(ImageFilter.MaxFilter(5))
    mask = mask.filter(ImageFilter.GaussianBlur(2)).point(lambda a: 255 if a > 127 else 0)
    best, rest = None, np.array(mask) > 0
    while rest.any():                       # keep the largest part
        y, x = np.argwhere(rest)[0]
        part = Image.fromarray((rest * 255).astype("uint8")).copy()
        ImageDraw.floodfill(part, (int(x), int(y)), 100)
        this = np.array(part) == 100
        if best is None or this.sum() > best.sum():
            best = this
        rest &= ~this
    y, x = np.argwhere(best)[0]
    around = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
    start, at, way, path = (x, y), (x, y), 0, []
    while True:                             # walk round the edge
        path.append(at)
        for turn in range(8):
            d = (way + 6 + turn) % 8
            to = (at[0] + around[d][0], at[1] + around[d][1])
            if best[to[1], to[0]]:
                at, way = to, d
                break
        if at == start and len(path) > 8:
            break
    p = np.array(path, float) - 20
    for _ in range(3):
        p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    along = np.r_[0, np.cumsum(np.hypot(*(np.roll(p, -1, 0) - p).T))]
    p = np.vstack([p, p[:1]])
    where = np.linspace(0, along[-1], POINTS, endpoint=False)
    p = np.c_[np.interp(where, along, p[:, 0]), np.interp(where, along, p[:, 1])]
    low, high = p.min(0), p.max(0)
    scale = (1000 - 2 * EDGE) / (high - low).max()
    move = 500 - (low + high) / 2 * scale
    return p * scale + move, [*move, GRID * scale]


def costs(p):
    """cost[i, j]: how far the outline strays from a straight line between points i and j."""
    n = len(p)
    cost = np.zeros((n, n))
    twice = np.vstack([p, p])
    for i in range(n):
        q = twice[i:i + n] - p[i]                                   # the outline, starting from i
        t = np.clip(q @ q.T / np.maximum((q ** 2).sum(1), 1e-9), 0, 1)     # t[a, j]: how far along the line to j point a is
        away = ((q[:, None] - t[..., None] * q[None]) ** 2).sum(2)
        cost[i, (i + np.arange(n)) % n] = np.triu(away).sum(0)
    return cost / n


def choose(p, cost, count, apart, seed):
    """Where to put the dots so that joining them looks most like the outline."""
    n = len(p)
    space = np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1))
    close = np.clip(apart - space, 0, None) ** 2 * 40
    np.fill_diagonal(close, 1e9)
    rng = random.Random(seed)
    costs, near = cost.tolist(), close.tolist()     # plain lists are quicker one at a time

    best = None
    for attempt in range(5):
        dots = sorted(int(attempt * n / count / 5 + k * n / count) % n for k in range(count))
        heat = 400.0
        for _ in range(6000):
            k = rng.randrange(count)
            old, before, after = dots[k], dots[k - 1], dots[(k + 1) % count]
            room = (after - before) % n
            if room < 2:
                continue
            new = (before + rng.randrange(1, room)) % n if rng.random() < .3 else (old + rng.choice((-3, -2, -1, 1, 2, 3))) % n
            if new == old or not 0 < (new - before) % n < room:
                continue
            worse = costs[before][new] + costs[new][after] - costs[before][old] - costs[old][after]
            worse += sum(near[new][d] - near[old][d] for d in dots if d != old)
            if worse < 0 or rng.random() < math.exp(-worse / heat):
                dots[k] = new
            heat = max(heat * .9985, .01)
        score = sum(costs[dots[k - 1]][dots[k]] for k in range(count))
        score += sum(near[a][b] for a in dots for b in dots if a < b)
        if best is None or score < best[0]:
            best = (score, dots)
    d = np.array(best[1])
    c = space[np.ix_(d, d)] + np.eye(count) * 9999
    top = min(range(count), key=lambda k: p[d[k]][1] + p[d[k]][0] * .3)     # start near the top left
    return cost[d, np.roll(d, -1)].sum(), c.min(), [int(d[(top + k) % count]) for k in range(count)]


def trace(pic):
    p, box = outline(pic)
    cost = costs(p)
    return pic, p, box, {count: choose(p, cost, count, apart, pic) for _, count, _, apart in SETS}


def sheet(rows, folder):
    for at in range(0, len(rows), 20):
        img = Image.new("RGB", (5 * 320, 4 * 320), "#ffffff")
        d = ImageDraw.Draw(img)
        for i, (name, pic, p, count, r, dots) in enumerate(rows[at:at + 20]):
            x, y = i % 5 * 320, i // 5 * 320
            q = [(x + a * .31, y + 10 + b * .31) for a, b in p]
            d.line(q + q[:1], fill="#ff6f59", width=2)
            for k, j in enumerate(dots):
                a, b = q[j]
                d.ellipse((a - r * .31, b - r * .31, a + r * .31, b + r * .31), fill="#1d2b53")
                d.text((a, b), str(k + 1), fill="#ffffff", anchor="mm")
            d.text((x + 6, y + 2), f"{name} {pic}", fill="#000000")
        img.save(Path(folder) / f"dots-{at // 20}.png")


def main():
    pics = [p for p in json.loads((ART / "pictures.json").read_text(encoding="utf8")) if p.get("hero") and p["id"] not in SKIP]
    with ProcessPoolExecutor(6) as pool:
        done = {pic: rest for pic, *rest in pool.map(trace, [p["id"] for p in pics])}
    names = {p["id"]: p["name"] for p in pics}
    # The better ten dots can draw it, the sooner it comes.
    order = sorted(done, key=lambda pic: done[pic][2][10][0])
    each, out, rows = len(order) // len(SETS), [], []
    for s, (name, count, r, apart) in enumerate(SETS):
        for pic in order[s * each:(s + 1) * each]:
            p, box, dots = done[pic]
            _, near, dots = dots[count]
            if near < 2 * r - 6:
                print("dots touch:", name, pic, round(near))
            p = np.roll(p, -dots[0], 0)
            out.append({"id": pic, "name": names[pic], "set": name, "r": r, "box": [round(v) for v in box],
                        "path": [round(v) for v in p.flatten()], "dots": [(d - dots[0]) % POINTS for d in dots]})
            rows.append((name, pic, p, count, r, out[-1]["dots"]))
    (GAME / "pictures.json").write_text("[\n" + ",\n".join(json.dumps(o, separators=(",", ":")) for o in out) + "\n]\n", encoding="utf8", newline="\n")
    print(len(out), "puzzles")
    if len(sys.argv) > 1:
        sheet(rows, sys.argv[1])


if __name__ == "__main__":
    main()
