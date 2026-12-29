"""Download the models and textures you picked after find_assets.py, into the engine's public folder.

picks.json:
  {"models":   [{"key": "barrel", "source": "polyhaven", "id": "Barrel_01", "height_m": 0.9},
                {"key": "boat",   "source": "polypizza", "id": "SxdMzDMKpS", "height_m": 2.4}],
   "textures": [{"key": "sand", "id": "damp_sand", "res": "2k", "repeat": 8}]}

Usage: python -X utf8 tools/fetch_assets.py hunt/picks.json --to engine/public/assets
Writes: <to>/ph/<id>/..., <to>/pp/<key>.glb, <to>/tex/<id>_*.jpg, <to>/manifest.json, <to>/credits.json.
Files already on disk are skipped. Refuses non-CC0 licences. Exits non-zero if any pick fails unless --allow-partial.
"""
import argparse
import json
import os
import re
import subprocess
import sys

UA = "Mozilla/5.0 (AG-Cartoon-World-Studio asset fetch)"


def curl(url: str, path: str) -> bool:
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return True
    os.makedirs(os.path.dirname(path), exist_ok=True)
    r = subprocess.run([
        "curl", "-sS", "-L", "--fail", "--retry", "8", "--retry-delay", "2", "--retry-all-errors",
        "-A", UA, url, "-o", path,
    ])
    return r.returncode == 0


def text(url: str) -> str:
    r = subprocess.run(
        ["curl", "-sS", "-L", "--retry", "6", "--retry-all-errors", "-A", UA, url],
        capture_output=True,
    )
    return r.stdout.decode("utf8", "ignore")


def mb_of(path: str) -> float:
    if os.path.isfile(path):
        return os.path.getsize(path) / 1e6
    total = 0
    for d, _, fs in os.walk(path):
        total += sum(os.path.getsize(os.path.join(d, f)) for f in fs)
    return total / 1e6


def main() -> int:
    ap = argparse.ArgumentParser(description="Fetch verified CC0 Poly Haven and poly.pizza models & textures.")
    ap.add_argument("picks", help="Path to picks.json")
    ap.add_argument("--to", default="public/assets", help="Output assets directory")
    ap.add_argument("--allow-partial", action="store_true", help="Exit 0 even if some picks fail")
    a = ap.parse_args()

    with open(a.picks, encoding="utf-8") as fh:
        picks = json.load(fh)
    root = a.to
    man_p, cred_p = os.path.join(root, "manifest.json"), os.path.join(root, "credits.json")
    if os.path.exists(man_p):
        with open(man_p, encoding="utf-8") as fh:
            man = json.load(fh)
    else:
        man = {"models": {}, "tex": {}}
    if os.path.exists(cred_p):
        with open(cred_p, encoding="utf-8") as fh:
            cred = {c["file"]: c for c in json.load(fh)}
    else:
        cred = {}

    bad, big = [], []

    for m in picks.get("models", []):
        key, src, mid = m["key"], m["source"], m["id"]
        if src == "polyhaven":
            try:
                files = json.loads(text(f"https://api.polyhaven.com/files/{mid}"))
                g = files["gltf"]["1k"]["gltf"]
                info = json.loads(text(f"https://api.polyhaven.com/info/{mid}"))
            except Exception:
                print(f"SKIP {key}: Poly Haven has no model '{mid}' - verify id from candidates.json")
                bad.append(key)
                continue
            base = os.path.join(root, "ph", mid)
            name = g["url"].split("/")[-1]
            ok = curl(g["url"], os.path.join(base, name))
            for rel_inc, f in g.get("include", {}).items():
                ok &= curl(f["url"], os.path.join(base, rel_inc))
            # Poly Haven is Z-up: [x, y, height] in mm
            h = m.get("height_m") or round(info.get("dimensions", [0, 0, 1000])[2] / 1000, 3)
            rel = f"ph/{mid}/{name}"
            cred[rel] = {
                "file": rel,
                "source": f"https://polyhaven.com/a/{mid}",
                "author": ", ".join(info.get("authors", {}).keys()),
                "license": "CC0",
            }
        elif src == "polypizza":
            page = text(f"https://poly.pizza/m/{mid}")
            if '"Licence"' not in page and "Public Domain" not in page:
                print(f"SKIP {key}: no model page at https://poly.pizza/m/{mid} - verify id from candidates.json")
                bad.append(key)
                continue
            lic_m = re.search(r'"Licence":"([^"]+)"', page)
            lic = lic_m.group(1) if lic_m else ("CC0" if "Public Domain (CC0)" in page else "")
            if "CC0" not in lic:
                print(f"SKIP {key}: poly.pizza {mid} licence is '{lic}', only CC0 is allowed")
                bad.append(key)
                continue
            glb = re.search(r"https://static\.poly\.pizza/[a-f0-9-]+\.glb", page)
            if not glb:
                print(f"SKIP {key}: no GLB link on https://poly.pizza/m/{mid}")
                bad.append(key)
                continue
            rel = f"pp/{key}.glb"
            ok = curl(glb.group(0), os.path.join(root, rel))
            h = m.get("height_m")
            if not h:
                print(f"WARN {key}: no height_m set; model will keep its random native scale. Add real height_m.")
            author = re.search(r'"Creator":\{"Username":"([^"]+)"', page)
            cred[rel] = {
                "file": rel,
                "source": f"https://poly.pizza/m/{mid}",
                "author": author.group(1) if author else "",
                "license": "CC0",
            }
        else:
            print(f"SKIP {key}: unknown source {src}")
            bad.append(key)
            continue

        man["models"][key] = {"path": "assets/" + rel, "height_m": h}
        on_disk = os.path.join(root, "ph", mid) if src == "polyhaven" else os.path.join(root, rel)
        mb = mb_of(on_disk)
        print(f"model {key:16s} {'ok' if ok else 'FAILED'}  height {h} m  {mb:.1f} MB")
        if mb > 150:
            big.append(f"{key} ({mb:.0f} MB)")
        if not ok:
            bad.append(key)

    for t in picks.get("textures", []):
        key, tid, res = t["key"], t["id"], t.get("res", "2k")
        try:
            files = json.loads(text(f"https://api.polyhaven.com/files/{tid}"))
            info = json.loads(text(f"https://api.polyhaven.com/info/{tid}"))
        except Exception:
            print(f"SKIP tex {key}: Poly Haven has no texture '{tid}'")
            bad.append(f"tex:{key}")
            continue
        maps = {}
        for kind in ("Diffuse", "nor_gl", "Rough", "AO"):
            if kind not in files:
                continue
            if res not in files[kind] or "jpg" not in files[kind][res]:
                continue
            u = files[kind][res]["jpg"]["url"]
            rel = f"tex/{tid}_{kind}.jpg"
            ok = curl(u, os.path.join(root, rel))
            maps[{"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough", "AO": "ao"}[kind]] = "assets/" + rel
            if not ok:
                bad.append(f"{key}:{kind}")
        size = info.get("dimensions", [2000, 2000])
        man["tex"][key] = {**maps, "tile_m": round(size[0] / 1000, 2), "repeat": t.get("repeat", 1)}
        cred[f"tex/{tid}_*.jpg"] = {
            "file": f"tex/{tid}_*.jpg",
            "source": f"https://polyhaven.com/a/{tid}",
            "author": ", ".join(info.get("authors", {}).keys()),
            "license": "CC0",
        }
        print(f"tex   {key:16s} {', '.join(maps)}  one tile = {man['tex'][key]['tile_m']} m")

    os.makedirs(root, exist_ok=True)
    with open(man_p, "w", encoding="utf-8") as fh:
        json.dump(man, fh, indent=1)
    with open(cred_p, "w", encoding="utf-8") as fh:
        json.dump(list(cred.values()), fh, indent=1, ensure_ascii=False)
    print("manifest:", man_p)
    if big:
        print(
            "HEAVY (Remotion copies public/ before every render; drop or swap if unused):",
            ", ".join(big),
        )
    if bad:
        print("PROBLEMS (fix or drop these picks):", ", ".join(bad))
        return 0 if a.allow_partial else 1
    print("RESULT: PASS | all CC0 picks fetched and indexed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
