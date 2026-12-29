#!/usr/bin/env bash
# Build the two hand-over files in dist/:
#   ag-cartoon-world-studio.skill   the skill itself (source, tools, docs, example scripts and worlds; no voices, no renders)
#   reels-render-bundle.zip         the same tree plus each reel's timing data and pre-mixed soundtrack, ready for tools/cloud_render.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import os, shutil, tempfile, zipfile
NAME = "ag-cartoon-world-studio"
root = os.getcwd(); stage = tempfile.mkdtemp(); dst = os.path.join(stage, NAME)
SKIP_TOP = {"models", "out", "logs", "dist", "STATE.md"}
def ignore(d, names):
    rel = os.path.relpath(d, root)
    out = {n for n in names if n in ("node_modules", "__pycache__", ".remotion") or n.endswith(".log")}
    if rel == ".": out |= SKIP_TOP & set(names)
    if rel == "engine": out |= {"out"} & set(names)
    if rel == os.path.join("engine", "fast"): out |= {"dist"} & set(names)
    if rel == os.path.join("engine", "public"): out |= {"reels"} & set(names)
    return out
shutil.copytree(root, dst, ignore=ignore)
os.makedirs("dist", exist_ok=True)
def pack(path):
    if os.path.exists(path): os.remove(path)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for d, _, files in os.walk(dst):
            for f in sorted(files):
                p = os.path.join(d, f); arc = os.path.relpath(p, stage)
                z.write(p, arc, compress_type=zipfile.ZIP_STORED if f.endswith((".m4a", ".jpg", ".png")) else zipfile.ZIP_DEFLATED)
    return os.path.getsize(path) / 1e6
print(f"{pack(os.path.join('dist', NAME + '.skill')):7.1f} MB  dist/{NAME}.skill")
n = 0
src = os.path.join(root, "engine", "public", "reels")
for rid in sorted(os.listdir(src)):
    d = os.path.join(src, rid)
    if rid.startswith("_") or not all(os.path.isfile(os.path.join(d, f)) for f in ("cues.json", "words.json", "visemes.json", "mix.m4a")): continue
    o = os.path.join(dst, "engine", "public", "reels", rid); os.makedirs(o)
    for f in ("cues.json", "words.json", "visemes.json", "mix.m4a"): shutil.copy2(os.path.join(d, f), o)
    n += 1
print(f"{pack(os.path.join('dist', 'reels-render-bundle.zip')):7.1f} MB  dist/reels-render-bundle.zip  ({n} reels with soundtrack)")
shutil.rmtree(stage)
PY
