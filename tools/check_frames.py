"""Quantitative Frame Quality Gate for AG-Cartoon-World-Studio (Pure NumPy + Pillow).

Measure rendered test stills BEFORE spending tokens on visual review or launching full shot renders.
Checks:
  1. Resolution (1920x1080 default expected).
  2. Non-blank / non-loading frame (std-dev and colour diversity check).
  3. Luminance balance (L50 median, P95-P05 dynamic range, shadow crush <8/255, highlight clip >250/255).
  4. Scene richness / edge density (Sobel gradient energy so empty floors / flat boxes fail early).

Usage:
  python -X utf8 tools/check_frames.py out/test/*.jpeg [--preset auto|day|night|sunset]
"""
import argparse
import glob
import os
import sys
import numpy as np
from PIL import Image

PRESETS = {
    "day":    {"l50_min": 55, "l50_max": 215, "range_min": 90, "crush_max": 22.0, "clip_max": 18.0, "edge_min": 9.0},
    "sunset": {"l50_min": 40, "l50_max": 205, "range_min": 85, "crush_max": 28.0, "clip_max": 18.0, "edge_min": 9.0},
    "night":  {"l50_min": 14, "l50_max": 150, "range_min": 65, "crush_max": 48.0, "clip_max": 12.0, "edge_min": 8.0},
    "auto":   {"l50_min": 14, "l50_max": 220, "range_min": 65, "crush_max": 50.0, "clip_max": 20.0, "edge_min": 8.0},
}


def _expand(items):
    out = []
    for it in items:
        m = sorted(glob.glob(it))
        out.extend(m if m else [it])
    return out


def analyze(path: str, spec: dict, expect_w: int, expect_h: int):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    arr = np.asarray(im, dtype=np.float32)
    lum = 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]

    l50 = float(np.median(lum))
    p05, p95 = float(np.percentile(lum, 5)), float(np.percentile(lum, 95))
    dyn = p95 - p05
    std = float(np.std(lum))
    crush = float(np.mean(lum < 8.0) * 100.0)
    clip = float(np.mean(lum > 250.0) * 100.0)

    # Downsample to ~480w for fast scale-invariant Sobel edge richness
    small = np.asarray(im.resize((480, max(1, round(480 * h / w))), Image.BILINEAR).convert("L"), dtype=np.float32)
    gx = small[1:-1, 2:] - small[1:-1, :-2]
    gy = small[2:, 1:-1] - small[:-2, 1:-1]
    edge = float(np.mean(np.hypot(gx, gy)))

    # Mean RGB saturation proxy
    cmax = np.max(arr, axis=2)
    cmin = np.min(arr, axis=2)
    sat = float(np.mean((cmax - cmin) / np.maximum(cmax, 1.0)) * 100.0)

    errs = []
    if expect_w and expect_h:
        valid_sizes = {(expect_w, expect_h)}
        if (expect_w, expect_h) == (1920, 1080):
            valid_sizes.add((1080, 1920))
        if (w, h) not in valid_sizes:
            errs.append(f"size {w}x{h} != {expect_w}x{expect_h}")
    if std < 6.0:
        errs.append(f"blank/flat frame (std={std:.1f})")
    if not (spec["l50_min"] <= l50 <= spec["l50_max"]):
        errs.append(f"L50={l50:.1f} outside [{spec['l50_min']},{spec['l50_max']}]")
    if dyn < spec["range_min"]:
        errs.append(f"low contrast P95-P05={dyn:.1f} < {spec['range_min']}")
    if crush > spec["crush_max"]:
        errs.append(f"shadow crush {crush:.1f}% > {spec['crush_max']}%")
    if clip > spec["clip_max"]:
        errs.append(f"highlight clip {clip:.1f}% > {spec['clip_max']}%")
    if edge < spec["edge_min"]:
        errs.append(f"low detail density edge={edge:.1f} < {spec['edge_min']} (scene may look empty)")

    status = "PASS" if not errs else "FAIL"
    print(
        f"{status:4s} | {os.path.basename(path):24s} | {w}x{h} | "
        f"L50={l50:5.1f} dyn={dyn:5.1f} crush={crush:4.1f}% clip={clip:4.1f}% sat={sat:4.1f}% edge={edge:4.1f}"
        + (f" | {'; '.join(errs)}" if errs else "")
    )
    return not errs


def main() -> int:
    ap = argparse.ArgumentParser(description="Measure frame resolution, exposure, contrast, and scene detail richness.")
    ap.add_argument("frames", nargs="+", help="Image paths or globs")
    ap.add_argument("--preset", choices=list(PRESETS.keys()), default="auto")
    ap.add_argument("--width", type=int, default=1920, help="Expected width (0 to skip size check)")
    ap.add_argument("--height", type=int, default=1080, help="Expected height (0 to skip size check)")
    args = ap.parse_args()

    paths = _expand(args.frames)
    if not paths:
        raise SystemExit("No frames matched")
    spec = PRESETS[args.preset]
    ok = True
    for p in paths:
        if not os.path.isfile(p):
            print(f"FAIL | missing file: {p}")
            ok = False
            continue
        ok &= analyze(p, spec, args.width, args.height)

    print("RESULT: PASS" if ok else "RESULT: FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
