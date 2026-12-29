"""Find free CC0 3D models and ground textures for a scene, by plain words.

Searches Poly Haven (all CC0, real-world sizes in metadata) and poly.pizza (only "Public Domain (CC0)" kept,
CC-BY dropped). Generates numbered contact sheets (8 words per image) and a draft picks.json.

Usage:
  python -X utf8 tools/find_assets.py --words "barrel, rope coil, lantern, wooden dock" --tex "wet sand, wooden planks" --out hunt/harbor
"""
import argparse
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import urllib.parse

UA = "Mozilla/5.0 (AG-Cartoon-World-Studio asset finder)"


def get(url: str, binary: bool = False):
    r = subprocess.run(
        ["curl", "-sS", "-L", "--retry", "4", "--retry-all-errors", "-A", UA, url],
        capture_output=True,
    )
    return r.stdout if binary else r.stdout.decode("utf8", "ignore")


def cache_json(path: str, url: str):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    raw = get(url)
    try:
        d = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Failed to fetch JSON catalog from {url}: {exc}") from exc
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(d, fh)
    return d


def words_of(s: str):
    return [w for w in re.split(r"[^a-z0-9]+", s.lower()) if len(w) > 1]


def ph_score(query: str, aid: str, a: dict) -> float:
    q = words_of(query)
    name = words_of(a.get("name", "") + " " + aid)
    tags = set(words_of(" ".join(a.get("tags", []) + a.get("categories", []))))
    s = 0.0
    for w in q:
        if w in name:
            s += 3
        elif any(n.startswith(w) or w.startswith(n) for n in name if len(n) > 3):
            s += 2
        if w in tags:
            s += 1.5
    if s and all(w in name or w in tags for w in q):
        s += 2
    return s


def search_polyhaven(query: str, kind: str, cache_dir: str, per: int):
    t = "models" if kind == "model" else "textures"
    allp = cache_json(os.path.join(cache_dir, f"ph_{t}.json"), f"https://api.polyhaven.com/assets?t={t}")
    hits = sorted(((ph_score(query, k, v), k, v) for k, v in allp.items()), key=lambda x: -x[0])
    out = []
    for s, k, v in hits[:per]:
        if s <= 0:
            break
        dims = v.get("dimensions")
        out.append({
            "source": "polyhaven",
            "id": k,
            "name": v.get("name", k),
            "license": "CC0",
            "score": round(s, 1),
            # models: W x H x D in meters (Poly Haven stores Z-up); textures: tile W x H
            "size_m": None if not dims else (
                [round(dims[0] / 1000, 2), round(dims[2] / 1000, 2), round(dims[1] / 1000, 2)]
                if len(dims) >= 3 else [round(d / 1000, 2) for d in dims]
            ),
            "thumb": f"https://cdn.polyhaven.com/asset_img/thumbs/{k}.png?width=256&height=256",
            "page": f"https://polyhaven.com/a/{k}",
            "kind": kind,
        })
    return out


def cached(url: str, cache_dir: str) -> str:
    p = os.path.join(cache_dir, "pp_" + hashlib.md5(url.encode()).hexdigest() + ".html")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as fh:
            return fh.read()
    h = get(url)
    with open(p, "w", encoding="utf-8") as fh:
        fh.write(h)
    return h


def is_cc0(page: str) -> bool:
    lic = re.search(r'"Licence":"([^"]+)"', page)
    return ("CC0" in lic.group(1)) if lic else ("Public Domain (CC0)" in page)


def search_polypizza(query: str, per: int, cache_dir: str):
    h = cached("https://poly.pizza/search/" + urllib.parse.quote(query), cache_dir)
    seen, items = set(), []
    for m in re.finditer(
        r'href="/m/([A-Za-z0-9]{8,14})"><div class="MuiCardMedia-root" title="([^"]*)".*?<img src="([^"]+)"',
        h,
        re.S,
    ):
        mid, title, thumb = m.groups()
        if mid in seen:
            continue
        seen.add(mid)
        items.append((mid, title, thumb))
    out = []
    for mid, title, thumb in items[: per * 3]:
        page = cached(f"https://poly.pizza/m/{mid}", cache_dir)
        if not is_cc0(page):
            continue
        glb = re.search(r"https://static\.poly\.pizza/[a-f0-9-]+\.glb", page)
        author = re.search(r'"Creator":\{"Username":"([^"]+)"', page)
        out.append({
            "source": "polypizza",
            "id": mid,
            "name": title,
            "license": "CC0",
            "size_m": None,
            "author": author.group(1) if author else "",
            "thumb": thumb,
            "glb": glb.group(0) if glb else None,
            "page": f"https://poly.pizza/m/{mid}",
            "kind": "model",
        })
        if len(out) >= per:
            break
    return out


def sheet(rows, path: str):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        print("Pillow is not installed, skipping sheet.jpg (pip install pillow)")
        return
    T, pad, lab = 200, 8, 210
    cols = max([len(c) for _, c in rows] + [1])
    W, H = lab + cols * (T + pad), len(rows) * (T + 34 + pad) + pad
    im = Image.new("RGB", (W, max(H, 60)), (24, 24, 28))
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype("arial.ttf", 15)
        fs = ImageFont.truetype("consola.ttf", 13)
    except OSError:
        f = fs = ImageFont.load_default()
    y = pad
    for word, cands in rows:
        d.text((pad, y + T // 2 - 8), word[:26], fill=(240, 240, 240), font=f)
        for i, c in enumerate(cands):
            x = lab + i * (T + pad)
            try:
                t = Image.open(io.BytesIO(get(c["thumb"], True))).convert("RGB")
                t.thumbnail((T, T))
                im.paste(t, (x + (T - t.width) // 2, y + (T - t.height) // 2))
            except Exception:
                d.rectangle([x, y, x + T, y + T], outline=(90, 90, 90))
            tag = f'{c["num"]}  ' + ("PH " if c["source"] == "polyhaven" else "PP ") + c["id"]
            sz = c.get("size_m")
            d.text((x, y + T + 2), tag[:30], fill=(120, 200, 255), font=fs)
            info = (
                (f"tile {sz[0]} m" if c.get("kind") == "texture" else
                 f"{sz[0]}x{sz[1]}x{sz[2]} m (WxHxD)" if len(sz) >= 3 else f"{sz[1]} m tall")
                if sz else c["name"]
            )
            d.text((x, y + T + 17), info[:30], fill=(190, 190, 190), font=fs)
        y += T + 34 + pad
    im.save(path, quality=88)


def main() -> int:
    ap = argparse.ArgumentParser(description="Search CC0 3D models & PBR textures and build contact sheets.")
    ap.add_argument("--words", required=True, help="comma separated things to find, in English")
    ap.add_argument("--tex", default="", help="comma separated ground or wall surfaces (Poly Haven textures)")
    ap.add_argument("--out", default="hunt")
    ap.add_argument("--per", type=int, default=5, help="candidates per word and source")
    ap.add_argument("--no-polypizza", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    cache = os.path.join(a.out, ".cache")
    os.makedirs(cache, exist_ok=True)
    res, rows = {}, []
    print("searching (about 5 s per word for poly.pizza, cached on the next run)", flush=True)
    for w in [x.strip() for x in a.words.split(",") if x.strip()]:
        c = search_polyhaven(w, "model", cache, a.per)
        if not a.no_polypizza:
            c += search_polypizza(w, a.per, cache)
        res[w] = c
        rows.append((w, c))
        print(f"{len(rows)}. {w}: {len(c)} candidates", flush=True)
    for w in [x.strip() for x in a.tex.split(",") if x.strip()]:
        c = search_polyhaven(w, "texture", cache, a.per)
        for x in c:
            x["thumb"] = f"https://cdn.polyhaven.com/asset_img/thumbs/{x['id']}.png?width=256&height=256"
        res["tex: " + w] = c
        rows.append(("tex: " + w, c))
        print(f"{len(rows)}. tex {w}: {len(c)} candidates", flush=True)
    for r, (w, cands) in enumerate(rows, 1):
        for k, c in enumerate(cands, 1):
            c["num"] = f"{r}.{k}"
    with open(os.path.join(a.out, "candidates.json"), "w", encoding="utf-8") as fh:
        json.dump(res, fh, ensure_ascii=False, indent=1)
    picks = os.path.join(a.out, "picks.json")
    if not os.path.exists(picks):
        key = lambda w: re.sub(r"[^a-z0-9]+", "_", w.lower().replace("tex: ", "")).strip("_")
        draft = {"models": [], "textures": []}
        for w, cands in rows:
            if not cands:
                continue
            c = cands[0]
            if w.startswith("tex: "):
                draft["textures"].append({"key": key(w), "id": c["id"], "res": "2k", "repeat": 4, "num": c["num"]})
            else:
                m = {"key": key(w), "source": c["source"], "id": c["id"], "num": c["num"]}
                m["height_m"] = c["size_m"][1] if c.get("size_m") else None
                draft["models"].append(m)
        with open(picks, "w", encoding="utf-8") as fh:
            json.dump(draft, fh, indent=1)
    pages = [rows[i:i + 8] for i in range(0, len(rows), 8)]
    for n, pg in enumerate(pages, 1):
        sheet(pg, os.path.join(a.out, f"sheet_{n}.jpg"))
    print("done:", os.path.join(a.out, "candidates.json"), f"{len(pages)} sheet(s): sheet_1.jpg ...")
    return 0


if __name__ == "__main__":
    sys.exit(main())
