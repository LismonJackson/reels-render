"""Side-by-side review sheet: top row = your test frames, bottom row = benchmark frames, same height.

Usage:
  python -X utf8 tools/sbs_sheet.py out/review.jpg --ours out/test/element-0.jpeg out/test/element-1.jpeg
  python -X utf8 tools/sbs_sheet.py out/review.jpg --ours out/test/*.jpeg --ref benchmark/w3_neon_city_4s.jpg --h 360 --max-width 1400
Without --ref, defaults to one 4s frame of each benchmark world.
"""
import argparse
import glob
import os
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))


def _expand(items):
    out = []
    for it in items:
        matches = sorted(glob.glob(it))
        out.extend(matches if matches else [it])
    return out


def _make_row(paths, label: str, h: int) -> Image.Image:
    if not paths:
        raise SystemExit(f"No images found for {label}")
    ims = []
    for p in paths:
        if not os.path.isfile(p):
            raise SystemExit(f"Image not found ({label}): {p}")
        im = Image.open(p).convert("RGB")
        ims.append(im.resize((round(im.width * h / im.height), h), Image.LANCZOS))
    r = Image.new("RGB", (sum(im.width for im in ims) + 8 * (len(ims) - 1), h + 30), (20, 20, 24))
    ImageDraw.Draw(r).text((8, 8), label, fill=(230, 230, 230))
    x = 0
    for im in ims:
        r.paste(im, (x, 30))
        x += im.width + 8
    return r


def main() -> int:
    ap = argparse.ArgumentParser(description="Build side-by-side comparison sheet against benchmark frames.")
    ap.add_argument("out", help="Output JPEG path")
    ap.add_argument("--ours", nargs="+", required=True, help="Rendered test frames (paths or globs)")
    ap.add_argument("--ref", nargs="*", default=[], help="Reference benchmark frames (defaults to benchmark/*_4s.jpg)")
    ap.add_argument("--h", type=int, default=420, help="Row height in px (default 420)")
    ap.add_argument("--max-width", type=int, default=1600, help="Cap final sheet width for crisp token-efficient review")
    args = ap.parse_args()

    ours = _expand(args.ours)
    refs = _expand(args.ref) if args.ref else sorted(glob.glob(os.path.join(HERE, "..", "benchmark", "*_4s.jpg")))

    a = _make_row(ours, "OURS", args.h)
    b = _make_row(refs, "BENCHMARK", args.h)
    sheet = Image.new("RGB", (max(a.width, b.width), a.height + b.height + 8), (20, 20, 24))
    sheet.paste(a, (0, 0))
    sheet.paste(b, (0, a.height + 8))

    if args.max_width and sheet.width > args.max_width:
        nh = round(sheet.height * args.max_width / sheet.width)
        sheet = sheet.resize((args.max_width, nh), Image.LANCZOS)

    out_dir = os.path.dirname(os.path.abspath(args.out))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    sheet.save(args.out, quality=90)
    print(f"{args.out} ({sheet.width}x{sheet.height})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
