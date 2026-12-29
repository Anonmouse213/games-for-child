"""Turn the chosen pictures into numbered tiles for the game.

    python -I tools/build.py <photo work folder> <cartoon work folder> [review folder]

Reads tools/picks.json (photos) and tools/cartoons.json, and writes pictures.json,
img/ and thumb/. With a review folder it also draws contact sheets showing each
picture next to its finished tiles at every size.

A photo pick is "number" or "number@x,y,size": the centre of the square crop as a
fraction of the width and height, and its side as a fraction of the shorter edge.
"""
import hashlib
import json
import os
import pickle
import re
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")  # the pool below already uses every core
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageOps

GAME = Path(__file__).resolve().parent.parent
FULL, THUMB = 640, 220
# (tiles across, most colours) from easiest to hardest.
LEVELS = ((16, 8), (24, 10), (36, 14), (50, 19))
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"


def to_lab(rgb):
    """sRGB 0-255 to OKLab, where distance matches how different colours look."""
    c = np.asarray(rgb, dtype=np.float64) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    lms = c @ np.array([[.4122214708, .2119034982, .0883024619],
                        [.5363325363, .6806995451, .2817188376],
                        [.0514459929, .1073969566, .6299787005]])
    return np.cbrt(lms) @ np.array([[.2104542553, 1.9779984951, .0259040371],
                                    [.7936177850, -2.4285922050, .7827717662],
                                    [-.0040720468, .4505937099, -.8086757660]])


def nearest(points, centres):
    # Squared distance without the |p|^2 term, which is the same for every centre.
    return ((centres ** 2).sum(1) - 2 * (points @ centres.T)).argmin(1)


def kmeans(points, weights, k):
    rng = np.random.default_rng(7)
    centres = [points[rng.choice(len(points), p=weights / weights.sum())]]
    gap = np.full(len(points), np.inf)
    for _ in range(k - 1):
        gap = np.minimum(gap, ((points - centres[-1]) ** 2).sum(1))
        if (gap * weights).sum() < 1e-9:
            break
        centres.append(points[(gap * weights).argmax()])
    centres = np.array(centres)
    for _ in range(25):
        label = nearest(points, centres)
        for i in range(len(centres)):
            mine = label == i
            if mine.any():
                centres[i] = np.average(points[mine], axis=0, weights=weights[mine])
    return centres


def blocks_of(img, n, sub=6):
    a = np.asarray(img.resize((n * sub, n * sub), Image.BOX), dtype=np.float64)
    return a.reshape(n, sub, n, sub, -1).swapaxes(1, 2).reshape(n * n, sub * sub, -1)


def tiles(img, n, colours, hero=None):
    """Return (list of hex colours, n*n colour indexes), biggest colour first."""
    blocks = blocks_of(img, n)
    # Count a change of hue for more than a change of shade, so shading does not
    # use up colours that the picture needs elsewhere.
    space = np.array([1, 1.7, 1.7])
    close = .085 if n < 30 else .065
    if hero is None:
        rgb = blocks.mean(1)
        group = np.zeros(n * n, dtype=int)
        lab = to_lab(rgb) * space
        centres = kmeans(lab, np.ones(n * n), colours)
        owner = np.zeros(len(centres), dtype=int)
        close = .05
    else:
        # Cartoons have clean edges, so each tile takes the colour most of it shows.
        # The character and the scene get their own colours: a white sheep must not
        # vanish into a pale sky. Dark features count extra so that eyes survive.
        alpha = blocks_of(hero, n)[..., 3] / 255
        group = (alpha.mean(1) > .45).astype(int)
        blab = to_lab(blocks)
        inside = np.where(group[:, None] == 1, alpha > .5, alpha <= .5)
        dark = (blab[..., 0] < .42) & inside & (group[:, None] == 1)
        votes = inside + (3.2 if n < 30 else 2.4) * dark + 1e-6
        flat, w = (blab * space).reshape(-1, 3), votes.reshape(-1)
        step = max(1, len(flat) // 5000) | 1
        rough = kmeans(flat[::step], w[::step], colours + 6)
        label = nearest(flat, rough).reshape(n * n, -1)
        tally = np.stack([(votes * (label == i)).sum(1) for i in range(len(rough))], 1)
        win = tally.argmax(1)
        rgb = np.array([blocks[t][label[t] == win[t]].mean(0) for t in range(n * n)])
        lab = to_lab(rgb) * space
        scenery = max(4, round(colours * .4))
        parts = [kmeans(lab[group == g], np.ones((group == g).sum()), k)
                 for g, k in ((0, scenery), (1, colours - scenery))]
        eyes = (group == 1) & (lab[:, 0] < .42)
        if eyes.any() and parts[1][:, 0].min() > .42:
            parts[1] = np.vstack([parts[1], lab[eyes].mean(0)])
        centres = np.concatenate(parts)
        owner = np.repeat([0, 1], [len(p) for p in parts])
    least = max(2, round(n * n * .004))
    while True:
        cost = ((lab[:, None] - centres[None]) ** 2).sum(2) + 9 * (group[:, None] != owner[None])
        label = cost.argmin(1)
        count = np.bincount(label, minlength=len(centres))
        gaps = np.sqrt(((centres[:, None] - centres[None]) ** 2).sum(2)) + np.eye(len(centres)) * 9
        # Colours on the same side merge sooner than character against scenery.
        gaps = gaps / np.where(owner[:, None] == owner[None], close, .045)
        # Every colour must be easy to tell apart and worth picking up.
        scarce = count.copy()
        scarce[(owner == 1) & (centres[:, 0] < .42) & (count > 0)] += least  # eyes may be tiny
        if scarce.min() < least and len(centres) > 3:
            drop = scarce.argmin()
        elif gaps.min() < 1 and len(centres) > 4:
            pair = np.unravel_index(gaps.argmin(), gaps.shape)
            drop = min(pair, key=lambda i: count[i])
            other = pair[0] if drop == pair[1] else pair[1]
            if owner[drop] != owner[other]:
                group[label == drop] = owner[other]
        else:
            break
        if (owner == owner[drop]).sum() == 1:
            group[group == owner[drop]] = 1 - owner[drop]
        centres, owner = np.delete(centres, drop, 0), np.delete(owner, drop)
    order = np.argsort(-count, kind="stable")
    rank = np.argsort(order)
    palette = ["%02x%02x%02x" % tuple(int(round(v)) for v in rgb[label == i].mean(0)) for i in order]
    return palette, rank[label]


def square(img, spec):
    cx, cy, size = (float(v) for v in spec.split(",")) if spec else (.5, .5, 1)
    side = min(img.size) * min(size, 1)
    left = min(max(cx * img.width - side / 2, 0), img.width - side)
    top = min(max(cy * img.height - side / 2, 0), img.height - side)
    return img.resize((FULL, FULL), Image.LANCZOS, box=(left, top, left + side, top + side))


def build_one(job):
    """Convert one picture, reusing the last result if neither it nor this script changed."""
    key = hashlib.sha256(Path(__file__).read_bytes() + repr(sorted(job.items())).encode())
    for part in ("scene", "hero", "file"):
        if part in job:
            key.update(Path(job[part]).read_bytes())
    saved = Path(tempfile.gettempdir()) / "colour-tile-build" / key.hexdigest()
    images = [GAME / "img" / f"{job['id']}.webp", GAME / "thumb" / f"{job['id']}.webp"]
    if saved.exists() and all(i.exists() for i in images):
        return pickle.loads(saved.read_bytes())
    result = convert(job)
    saved.parent.mkdir(exist_ok=True)
    saved.write_bytes(pickle.dumps(result))
    return result


def convert(job):
    hero = None
    if job["kind"] == "cartoons":
        back = Image.open(job["scene"]).convert("RGB")
        hero = Image.open(job["hero"]).convert("RGBA")
        img = back.copy()
        img.paste(hero, (0, 0), hero)
        back.save(GAME / "img" / f"{job['id']}.webp", quality=80, method=4)
        hero.save(GAME / "img" / f"{job['id']}-hero.webp", quality=82, method=4)
        source = img
    else:
        img = square(ImageOps.exif_transpose(Image.open(job["file"])).convert("RGB"), job["crop"])
        img = ImageOps.autocontrast(img, cutoff=.5, preserve_tone=True)
        img.save(GAME / "img" / f"{job['id']}.webp", quality=74, method=6)
        source = ImageEnhance.Color(img).enhance(1.25)
    img.resize((THUMB, THUMB), Image.LANCZOS).save(GAME / "thumb" / f"{job['id']}.webp", quality=74, method=6)
    levels, previews = [], []
    for n, colours in LEVELS:
        palette, grid = tiles(source, n, colours, hero)
        levels.append({"n": n, "pal": palette, "grid": "".join(DIGITS[i] for i in grid)})
        rgb = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in palette], dtype=np.uint8)
        previews.append(rgb[grid].reshape(n, n, 3))
    entry = {"id": job["id"], "name": job["name"], "cat": job["cat"], "levels": levels}
    if hero:
        entry["hero"] = 1
    return entry, np.asarray(img.resize((150, 150), Image.LANCZOS)), previews


def jobs(photos, toons):
    picks = json.loads(Path(__file__).with_name("picks.json").read_text(encoding="utf-8"))
    found = json.loads((photos / "candidates.json").read_text(encoding="utf-8"))
    out, credits = [], []
    for name in json.loads(Path(__file__).with_name("cartoons.json").read_text(encoding="utf-8")):
        ident = name.lower().replace(" ", "-")
        title = re.sub(r" face$|^Front-facing |^Spouting |^Full | with face$", "", name).capitalize()
        title = {"Ewe": "Sheep", "Lady beetle": "Ladybird", "Hippopotamus": "Hippo", "Rhinoceros": "Rhino",
                 "Sauropod": "Long-neck dinosaur", "T-rex": "T. rex", "Front-facing baby chick": "Baby chick",
                 "Glowing star": "Star", "Ringed planet": "Planet"}.get(name, title)
        out.append({"kind": "cartoons", "cat": "cartoons", "id": "c-" + ident, "name": title,
                    "scene": str(toons / "cartoons" / f"{ident}-scene.png"),
                    "hero": str(toons / "cartoons" / f"{ident}-hero.png")})
    for cat in ("animals", "landscapes"):
        for subject, chosen in picks[cat].items():
            # "animals/Sunflower" borrows a photo that was found under the other heading.
            shelf, _, subject = subject.rpartition("/")
            for i, pick in enumerate(chosen):
                number, _, rest = str(pick).partition("@")
                crop, _, title = rest.partition("|")
                cand = found[shelf or cat][subject][int(number)]
                ident = f"{cat[0]}-{re.sub(r'[^a-z]+', '-', subject.lower())}-{number}"
                name = title or subject
                out.append({"kind": "photos", "cat": cat, "id": ident, "name": name,
                            "file": str(photos / "cands" / cand["file"]), "crop": crop})
                credits.append(f"| {name} | {cand['by'].replace('|', '/')} | {cand['source']} | {cand['licence']} | {cand['page']} |")
    return out, credits


def review(folder, results):
    folder.mkdir(parents=True, exist_ok=True)
    cell, across, rows = 150, 2, 7
    for start in range(0, len(results), across * rows):
        sheet = Image.new("RGB", (across * (cell * 5 + 14), rows * (cell + 14)), "white")
        draw = ImageDraw.Draw(sheet)
        for i, (entry, full, previews) in enumerate(results[start:start + across * rows]):
            x, y = i % across * (cell * 5 + 14), i // across * (cell + 14)
            draw.text((x + 2, y), entry["id"] + "  colours " + "/".join(str(len(l["pal"])) for l in entry["levels"]), fill="black")
            for j, part in enumerate([full] + previews):
                sheet.paste(Image.fromarray(part).resize((cell - 4, cell - 4), Image.NEAREST), (x + j * cell, y + 12))
        sheet.save(folder / f"review-{start // (across * rows):02d}.png")


def main():
    photos, toons = Path(sys.argv[1]), Path(sys.argv[2])
    for sub in ("img", "thumb"):
        (GAME / sub).mkdir(exist_ok=True)
    todo, credits = jobs(photos, toons)
    with ProcessPoolExecutor(max(2, (os.cpu_count() or 4) - 2)) as pool:
        results = list(pool.map(build_one, todo, chunksize=2))
    keep = {e["id"] for e, _, _ in results} | {e["id"] + "-hero" for e, _, _ in results if e.get("hero")}
    for sub in ("img", "thumb"):
        for path in (GAME / sub).glob("*.webp"):
            if path.stem not in keep:
                path.unlink()
    (GAME / "pictures.json").write_text(json.dumps([e for e, _, _ in results], separators=(",", ":")), encoding="utf-8")
    head = Path(__file__).with_name("credits-head.md").read_text(encoding="utf-8")
    (GAME / "CREDITS.md").write_text(head + "\n".join(credits) + "\n", encoding="utf-8")
    if len(sys.argv) > 3:
        review(Path(sys.argv[3]), results)
    print(len(results), "pictures")


if __name__ == "__main__":
    main()
