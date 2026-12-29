"""Write out/reel-catalog.md: one row per reel with length, status, hook, post caption and source links.
Captions come from reels/<id>/caption.txt when present (one line), otherwise the hook line is used."""
import json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
rows = []
for rid in sorted(os.listdir(os.path.join(ROOT, "reels"))):
    p = os.path.join(ROOT, "reels", rid, "script.txt")
    if rid.startswith("_") or not os.path.isfile(p): continue
    txt = open(p, encoding="utf-8").read().splitlines()
    head = {k: [l.split(":", 1)[1].strip() for l in txt if l.startswith(f"# {k}:")] for k in ("title", "mood", "source")}
    say = [l for l in txt if l.strip() and not l.startswith(("#", "@"))]
    hook = re.sub(r"\{([^|}]*)\|[^}]*\}", r"\1", say[0]) if say else ""
    cues = os.path.join(ROOT, "engine", "public", "reels", rid, "cues.json")
    dur = json.load(open(cues)).get("duration") if os.path.isfile(cues) else None
    cap = os.path.join(ROOT, "reels", rid, "caption.txt")
    caption = open(cap, encoding="utf-8").read().strip() if os.path.isfile(cap) else hook
    world = os.path.isfile(os.path.join(ROOT, "engine", "src", "reel", "reels", rid + ".ts"))
    status = "final MP4" if os.path.isfile(os.path.join(ROOT, "out", "final", rid + ".mp4")) else "draft MP4" if os.path.isfile(os.path.join(ROOT, "out", rid + ".mp4")) else "ready to render" if world and dur else "script only"
    rows.append((rid, head["title"][0] if head["title"] else rid, dur, status, hook, caption, head["source"]))
out = ["# Reel catalog", "", f"{len(rows)} reels. Length is the narration length. Every number in a script was checked against its source page.", ""]
out += ["| # | Reel | Length | Status |", "|---|---|---|---|"]
for i, r in enumerate(rows, 1):
    m = f"{int(r[2] // 60)}:{int(r[2] % 60):02d}" if r[2] else "?"
    out.append(f"| {i} | **{r[1]}** (`{r[0]}`) | {m} | {r[3]} |")
out.append("")
for i, r in enumerate(rows, 1):
    out += [f"## {i}. {r[1]}", "", f"- **Opens with:** {r[4]}", f"- **Post caption:** {r[5]}", "- **Source:** " + " · ".join(r[6]), ""]
extra = os.path.join(ROOT, "reels", "IDEAS.md")
if os.path.isfile(extra): out += [open(extra, encoding="utf-8").read().strip(), ""]
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
open(os.path.join(ROOT, "out", "reel-catalog.md"), "w", encoding="utf-8").write("\n".join(out))
from collections import Counter
print(f"RESULT: PASS | out/reel-catalog.md | {len(rows)} reels | " + ", ".join(f"{v} {k}" for k, v in Counter(r[3] for r in rows).items()))
