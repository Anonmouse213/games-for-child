"""Find CC0 / public domain photos and lay them out for review.

    python -I tools/find_photos.py <work folder>

Animals come from iNaturalist (labelled by species, best-liked first) and landscapes
from Openverse. Saves candidate photos in <work folder>/cands, their source and
licence in candidates.json, and numbered contact sheets. Nothing reaches the game
until it is picked by hand in tools/picks.json.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

AGENT = "tile-picture-finder/1.0 (hobby script)"
ANIMALS_EACH, LANDSCAPES_EACH = 7, 20


def get(url, tries=3):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": AGENT})
            with urllib.request.urlopen(req, timeout=40) as res:
                return res.read()
        except urllib.error.HTTPError as err:
            wait = int(err.headers.get("Retry-After") or 4 * (attempt + 1))
            if err.code not in (429, 500, 502, 503) or attempt == tries - 1 or wait > 60:
                raise
            time.sleep(wait)


def animals(taxon):
    query = urllib.parse.urlencode({
        "taxon_name": taxon, "photo_license": "cc0", "photos": "true",
        "order_by": "votes", "order": "desc", "per_page": "25",
    })
    out = []
    for obs in json.loads(get("https://api.inaturalist.org/v1/observations?" + query))["results"]:
        photo = next((p for p in obs["photos"] if p.get("license_code") == "cc0"), None)
        size = (photo or {}).get("original_dimensions") or {}
        if not photo or min(size.get("width") or 0, size.get("height") or 0) < 600:
            continue
        out.append({"licence": "CC0", "source": "iNaturalist", "page": obs["uri"],
                    "by": (obs["user"].get("name") or obs["user"]["login"]),
                    "url": photo["url"].replace("/square.", "/large.")})
    return out[:ANIMALS_EACH]


def landscapes(terms):
    query = urllib.parse.urlencode({"q": terms, "license": "cc0,pdm", "category": "photograph",
                                    "page_size": str(LANDSCAPES_EACH)})
    return [{"licence": {"cc0": "CC0", "pdm": "Public domain"}[r["license"]],
             "source": r["source"], "page": r["foreign_landing_url"],
             "by": r.get("creator") or "", "url": r["thumbnail"]}
            for r in json.loads(get("https://api.openverse.org/v1/images/?" + query))["results"]]


def sheets(work, name, found, cols, cell=200, rows=8):
    lines = [(s, c[i:i + cols], i) for s, c in found.items() for i in range(0, len(c), cols)]
    for start in range(0, len(lines), rows):
        chunk = lines[start:start + rows]
        sheet = Image.new("RGB", (cell * cols, (cell + 15) * len(chunk)), "white")
        draw = ImageDraw.Draw(sheet)
        for r, (subject, cands, offset) in enumerate(chunk):
            for c, cand in enumerate(cands):
                draw.text((c * cell + 2, r * (cell + 15) + 1), f"{subject} {offset + c}", fill="black")
                path = work / "cands" / cand["file"]
                if path.exists():
                    img = ImageOps.contain(Image.open(path).convert("RGB"), (cell - 4, cell - 4))
                    sheet.paste(img, (c * cell, r * (cell + 15) + 14))
        sheet.save(work / f"{name}-{start // rows:02d}.jpg", quality=80)


def main():
    work = Path(sys.argv[1])
    (work / "cands").mkdir(parents=True, exist_ok=True)
    subjects = json.loads(Path(__file__).with_name("subjects.json").read_text(encoding="utf-8"))
    store = work / "candidates.json"
    found = json.loads(store.read_text(encoding="utf-8")) if store.exists() else {}
    downloads = []

    def fetch(cand):
        path = work / "cands" / cand["file"]
        if path.exists():
            return
        try:
            path.write_bytes(get(cand["url"]))
            Image.open(path).verify()
        except Exception as err:
            path.unlink(missing_ok=True)
            print("skipped", cand["file"], err, flush=True)

    # Searches go one at a time, at most one a second; image downloads run alongside.
    with ThreadPoolExecutor(8) as pool:
        for kind, search in (("landscapes", landscapes), ("animals", animals)):
            group = found.setdefault(kind, {})
            for subject, terms in subjects[kind].items():
                if subject not in group:
                    began = time.monotonic()
                    try:
                        group[subject] = search(terms)
                    except Exception as err:
                        print(subject, "FAILED", err, flush=True)
                        continue
                    slug = re.sub(r"\W+", "-", subject.lower())
                    for i, cand in enumerate(group[subject]):
                        cand["file"] = f"{slug}-{i}.jpg"
                    time.sleep(max(0, 1 - (time.monotonic() - began)))
                downloads += [pool.submit(fetch, c) for c in group[subject]]
        for d in downloads:
            d.result()
    store.write_text(json.dumps(found, indent=1, ensure_ascii=False), encoding="utf-8")
    sheets(work, "animals", found["animals"], ANIMALS_EACH)
    sheets(work, "landscapes", found["landscapes"], 7)
    for kind, group in found.items():
        print(kind, {s: len(c) for s, c in group.items()})


if __name__ == "__main__":
    main()
