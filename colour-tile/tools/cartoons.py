"""Fetch cartoon characters and draw a simple scene behind each one.

    python -I tools/cartoons.py <work folder>

Characters are Microsoft's Fluent Emoji (MIT licence). The scenes are drawn here.
Saves <work>/cartoons/<id>-scene.png and <id>-hero.png (the character on its own,
so the game can make it dance), plus contact sheets to look through.
"""
import json
import math
import random
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 640
REPO = "microsoft/fluentui-emoji"
AGENT = "tile-picture-finder/1.0 (hobby script)"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def hill(d, base, height, colour, phase=0.0, waves=1.0):
    pts = [(x, base - height * math.sin(math.pi * (waves * x / SIZE + phase)))
           for x in range(0, SIZE + 1, 8)]
    d.polygon(pts + [(SIZE, SIZE), (0, SIZE)], fill=colour)


def dot(d, x, y, r, colour):
    d.ellipse((x - r, y - r, x + r, y + r), fill=colour)


def cloud(d, x, y, s, colour="#ffffff"):
    for dx, dy, r in ((-42, 8, 28), (0, -8, 40), (42, 8, 30)):
        dot(d, x + dx * s, y + dy * s, r * s, colour)
    d.rounded_rectangle((x - 66 * s, y + 6 * s, x + 70 * s, y + 38 * s), 16 * s, fill=colour)


def flower(d, x, y, petal, r=15):
    for i in range(5):
        a = i * math.tau / 5
        dot(d, x + r * math.cos(a), y + r * math.sin(a), r * .8, petal)
    dot(d, x, y, r * .7, "#ffd447")


def tree(d, x, base, s, leaf, trunk="#8a5a3c"):
    d.rectangle((x - 13 * s, base - 90 * s, x + 13 * s, base), fill=trunk)
    for dx, dy, r in ((-36, -110, 46), (36, -110, 46), (0, -160, 54)):
        dot(d, x + dx * s, base + dy * s, r * s, leaf)


def palm(d, x, base, s):
    d.polygon([(x - 10 * s, base), (x + 14 * s, base), (x + 26 * s, base - 230 * s), (x + 10 * s, base - 230 * s)], fill="#9a6a42")
    for a in (-160, -125, -55, -20, 10, 170):
        r = math.radians(a)
        tip = (x + 18 * s + 120 * s * math.cos(r), base - 230 * s + 90 * s * math.sin(r) + 24 * s)
        d.line([(x + 18 * s, base - 230 * s), tip], fill="#2f9e58", width=int(30 * s))


def scene(kind, d, rnd):
    def fill(c):
        d.rectangle((0, 0, SIZE, SIZE), fill=c)

    if kind in ("meadow", "farm", "garden", "rainbow"):
        fill({"meadow": "#8fd3f7", "farm": "#a9e0f5", "garden": "#bfe8f2", "rainbow": "#b9dcff"}[kind])
        if kind == "rainbow":
            for i, c in enumerate(("#f4606c", "#ff9f45", "#ffd94d", "#6fcf74", "#5aa9f0", "#a77be8")):
                r = 330 - i * 30
                d.ellipse((320 - r, 400 - r, 320 + r, 400 + r), fill=c)
            dot(d, 320, 400, 150, "#b9dcff")
        else:
            dot(d, 560, 84, 58, "#ffd447")
        cloud(d, 110, 110, 1.0)
        hill(d, 470, 60, "#8bcf6b", .1)
        if kind == "farm":
            d.rectangle((40, 330, 170, 450), fill="#d9534a")
            d.polygon([(26, 334), (105, 262), (184, 334)], fill="#8f3b3b")
            d.rectangle((84, 380, 126, 450), fill="#fff3dc")
        hill(d, 540, 46, "#5fb75a", .55)
        if kind in ("garden", "meadow"):
            colours = ("#ff7fa8", "#ffffff", "#b78cf0", "#ff9f45")
            for i, x in enumerate((50, 130, 520, 596)):
                flower(d, x, 575 - 34 * (i % 2), colours[i], 19 if kind == "garden" else 14)
    elif kind == "autumn":
        fill("#ffe2b0")
        for x, c in ((70, "#e8743b"), (190, "#f2a93b"), (470, "#d9534a"), (585, "#f2a93b")):
            tree(d, x, 470, 1.25, c)
        hill(d, 500, 36, "#c98b4a", .1)
        hill(d, 560, 30, "#a86b3c", .6)
    elif kind == "savanna":
        fill("#aee0f2")
        dot(d, 540, 110, 70, "#ffd447")
        hill(d, 450, 40, "#f0cd7a", .1)
        d.rectangle((92, 270, 112, 460), fill="#7a5236")
        d.ellipse((10, 210, 200, 296), fill="#6f9e4c")
        hill(d, 530, 40, "#dfb052", .6)
    elif kind == "jungle":
        fill("#c5ecb4")
        for x, c in ((40, "#4fae62"), (600, "#4fae62"), (150, "#76c573"), (500, "#76c573")):
            dot(d, x, 90, 120, c)
        for x in (60, 565):
            d.rectangle((x, 120, x + 26, 520), fill="#8a5f3f")
        hill(d, 510, 40, "#3f9a57", .2)
        hill(d, 570, 26, "#2c7a4b", .6)
    elif kind == "desert":
        fill("#9fdcf0")
        dot(d, 540, 100, 62, "#ffd447")
        hill(d, 440, 70, "#f3c778", .2)
        d.rounded_rectangle((64, 270, 104, 470), 20, fill="#4d9d5c")
        d.rounded_rectangle((26, 320, 56, 400), 15, fill="#4d9d5c")
        d.rounded_rectangle((112, 300, 142, 380), 15, fill="#4d9d5c")
        d.rectangle((40, 376, 130, 400), fill="#4d9d5c")
        hill(d, 530, 46, "#e5a857", .6)
    elif kind == "pond":
        fill("#b5e6f5")
        hill(d, 330, 60, "#8bcf6b", .1)
        d.rectangle((0, 390, SIZE, SIZE), fill="#4bb0d8")
        for x, y in ((80, 470), (560, 500), (120, 590), (500, 600)):
            d.ellipse((x - 62, y - 22, x + 62, y + 22), fill="#3f9a57")
        dot(d, 76, 456, 18, "#ff9ac0")
        dot(d, 566, 486, 18, "#ff9ac0")
        cloud(d, 540, 90, 1.0)
    elif kind == "beach":
        fill("#9bdcf5")
        cloud(d, 480, 100, 1.0)
        d.rectangle((0, 300, SIZE, 440), fill="#3aa3d0")
        d.rectangle((0, 420, SIZE, 450), fill="#d8f4fa")
        d.rectangle((0, 446, SIZE, SIZE), fill="#f7d794")
        palm(d, 70, 500, 1.2)
    elif kind == "sea":
        for i, c in enumerate(("#7fd6ee", "#55bfe3", "#3aa3d3", "#2b86bd")):
            d.rectangle((0, i * 150, SIZE, SIZE), fill=c)
        hill(d, 580, 30, "#f2cf8d", .1)
        for x, c in ((60, "#ff7f7f"), (580, "#ff9f45"), (520, "#b78cf0")):
            for dx in (-24, 0, 24):
                d.rounded_rectangle((x + dx - 9, 500 - abs(24 - dx), x + dx + 9, 610), 9, fill=c)
        for _ in range(9):
            dot(d, rnd.choice((rnd.randint(20, 130), rnd.randint(510, 620))), rnd.randint(40, 440), rnd.randint(9, 20), "#c9f0fb")
    elif kind == "snow":
        fill("#8cc4ee")
        for x, h in ((130, 250), (430, 300)):
            d.polygon([(x - 210, 480), (x, 480 - h), (x + 210, 480)], fill="#6a93c9")
            d.polygon([(x - 70, 480 - h * .667), (x, 480 - h), (x + 70, 480 - h * .667)], fill="#ffffff")
        hill(d, 470, 30, "#dcecfa", .1)
        hill(d, 550, 30, "#ffffff", .6)
        for _ in range(16):
            dot(d, rnd.randint(10, 630), rnd.randint(10, 400), 8, "#ffffff")
    elif kind == "night":
        fill("#2f3f86")
        dot(d, 530, 110, 66, "#ffe9a3")
        for _ in range(16):
            dot(d, rnd.randint(10, 430), rnd.randint(10, 330), rnd.randint(6, 10), "#fff6cf")
        hill(d, 480, 60, "#3f6b8f", .1)
        hill(d, 560, 40, "#2d5570", .6)
    elif kind == "space":
        fill("#2b2560")
        for _ in range(26):
            dot(d, rnd.randint(10, 630), rnd.randint(10, 630), rnd.randint(5, 10), "#fdf3c4")
        dot(d, 90, 110, 62, "#f27fb2")
        dot(d, 570, 540, 84, "#48c0b8")
    else:
        raise ValueError(kind)


def main():
    work = Path(sys.argv[1])
    raw, out = work / "emoji", work / "cartoons"
    raw.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    wanted = json.loads(Path(__file__).with_name("cartoons.json").read_text(encoding="utf-8"))
    tree_api = json.loads(get(f"https://api.github.com/repos/{REPO}/git/trees/main?recursive=1"))
    paths = {p["path"].split("/")[1]: p["path"] for p in tree_api["tree"]
             if "/3D/" in p["path"] and p["path"].endswith("_3d.png")}
    made = []
    for name, kind in wanted.items():
        if name not in paths:
            print("not in the collection:", name)
            continue
        ident = name.lower().replace(" ", "-")
        source = raw / f"{ident}.png"
        if not source.exists():
            source.write_bytes(get(f"https://raw.githubusercontent.com/{REPO}/main/" + urllib.parse.quote(paths[name])))
        art = Image.open(source).convert("RGBA")
        art = art.crop(art.getbbox())
        scale = 570 / max(art.size)
        art = art.resize((round(art.width * scale), round(art.height * scale)), Image.LANCZOS)
        hero = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        hero.paste(art, ((SIZE - art.width) // 2, 612 - art.height if art.height > 480 else 350 - art.height // 2))
        back = Image.new("RGB", (SIZE, SIZE))
        scene(kind, ImageDraw.Draw(back), random.Random(ident))
        back.save(out / f"{ident}-scene.png")
        hero.save(out / f"{ident}-hero.png")
        made.append((ident, back, hero))
    cell, cols = 200, 8
    for start in range(0, len(made), 40):
        chunk = made[start:start + 40]
        sheet = Image.new("RGB", (cell * cols, (cell + 14) * math.ceil(len(chunk) / cols)), "white")
        d = ImageDraw.Draw(sheet)
        for i, (ident, back, hero) in enumerate(chunk):
            full = back.copy()
            full.paste(hero, (0, 0), hero)
            x, y = i % cols * cell, i // cols * (cell + 14)
            sheet.paste(full.resize((cell - 4, cell - 4), Image.LANCZOS), (x, y + 13))
            d.text((x + 2, y), ident, fill="black")
        sheet.save(work / f"cartoon-sheet-{start // 40}.jpg", quality=85)
    print(len(made), "cartoons")


if __name__ == "__main__":
    main()
