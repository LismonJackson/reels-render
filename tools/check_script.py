"""Deterministic Anti-AI-Slop & Spoken-Narration Gate for AG-Cartoon-World-Studio.

Checks a narration script before voice recording/TTS to guarantee:
  1. Pure spoken words: no stage directions ([pause], (laughs)), markdown headers, bullets, or emojis.
  2. Numbers written as spoken words (flags raw digits/symbols like 1700s, $50, 42% that trip TTS/alignment).
  3. Zero LLM copywriting slop clichés or hollow openers.
  4. Clean WPM duration telemetry (default 150 WPM).

Usage:
  python -X utf8 tools/check_script.py voice/script.txt [--allow-digits]
"""
import argparse
import re
import sys

SLOP_WORDS = [
    r"\bdelve\b",
    r"\btapestry\b",
    r"\bparadigm shift\b",
    r"\bgame[- ]changer\b",
    r"\bcutting[- ]edge\b",
    r"\brevolutionize\b",
    r"\bunleash\b",
    r"\bunlock the power\b",
    r"\btestament to\b",
    r"\bmultifaceted\b",
    r"\bmyriad\b",
    r"\bplethora\b",
    r"\bsymphony of\b",
    r"\bbeacon of\b",
    r"\bholistic\b",
    r"\bsynergy\b",
    r"\bmeticulously\b",
    r"\bintricacies\b",
    r"\bparamount\b",
    r"\bpivotal\b",
    r"\bin today'?s fast[- ]paced world\b",
    r"\blet'?s dive in\b",
    r"\bwithout further ado\b",
    r"\bbuckle up\b",
    r"\bit'?s not just\b[^.\n]{1,60}\bit'?s\b",
]

EMOJI_RE = re.compile(
    "[\U0001F300-\U0001F9FF\U0001FA00-\U0001FAFF\u2600-\u27BF]",
    flags=re.UNICODE,
)


def main() -> int:
    ap = argparse.ArgumentParser(description="Validate narration script for clean spoken TTS and zero AI slop.")
    ap.add_argument("script", help="Path to narration .txt file")
    ap.add_argument("--wpm", type=float, default=150.0, help="Target speaking rate in words/min (default 150)")
    ap.add_argument("--allow-digits", action="store_true", help="Do not fail on raw numeric digits")
    args = ap.parse_args()

    with open(args.script, encoding="utf-8") as fh:
        raw = fh.read()

    text = raw.strip()
    if not text:
        print("FAIL | script is empty")
        return 1

    fails = []
    warns = []

    # 1. Stage directions / markup
    brackets = re.findall(r"\[[^\]\n]{1,60}\]|\([^)\n]{1,60}\)|<[^>\n]{1,40}>", text)
    if brackets:
        fails.append(f"stage directions / brackets found ({len(brackets)}): {', '.join(brackets[:4])}")

    md_lines = [ln.strip() for ln in text.splitlines() if re.match(r"^(#{1,6}\s|[-*+]\s|\d+\.\s|```)", ln.strip())]
    if md_lines:
        fails.append(f"markdown formatting lines found ({len(md_lines)}): {md_lines[0][:50]}")

    if EMOJI_RE.search(text):
        fails.append("emoji characters found in spoken narration")

    # 2. Raw digits / symbols (voice step requires numbers as words)
    digits = re.findall(r"\b\d[\d,.:/%$]*[A-Za-z]*\b|[$€£%]", text)
    if digits:
        msg = f"raw digits/symbols found ({len(digits)}): {', '.join(digits[:6])} (write numbers as spoken words)"
        if args.allow_digits:
            warns.append(msg)
        else:
            fails.append(msg)

    # 3. Anti-LLM-Slop vocabulary
    hits = []
    for pat in SLOP_WORDS:
        m = re.search(pat, text, flags=re.IGNORECASE)
        if m:
            hits.append(m.group(0))
    if hits:
        fails.append(f"AI-slop phrases detected ({len(hits)}): {', '.join(hits[:6])}")

    words = re.findall(r"[A-Za-zÀ-ÿ]+(?:'[A-Za-zÀ-ÿ]+)?", text)
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    est_sec = (len(words) / max(1.0, args.wpm)) * 60.0

    print(f"script: {args.script}")
    print(f"stats : {len(words)} words | {len(sentences)} sentences | est {est_sec:.1f} s @ {args.wpm:.0f} WPM")
    for w in warns:
        print(f"WARN  : {w}")
    for f in fails:
        print(f"FAIL  : {f}")

    if fails:
        print("RESULT: FAIL")
        return 1
    print("RESULT: PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
