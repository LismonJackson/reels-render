"""Zero-Key CC0 Background Music MCP Server (`ag-music`) for Antigravity & AG-Cartoon-World-Studio.

Uses the public Openverse Audio API (no API key required) to search and download verified CC0 / commercial
royalty-free background music tracks with exact duration filtering and credits tracking.

Supports:
  1. Standard MCP JSON-RPC 2.0 over stdio (default when run with no --cli flag)
  2. Direct CLI mode for scripts/pipelines:
       python -X utf8 ag_music_mcp.py --cli search --query "pizzicato" --limit 5
       python -X utf8 ag_music_mcp.py --cli pick --mood playful --out ./music
"""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.parse

UA = "Mozilla/5.0 (ag-music-mcp/1.0; AG-Cartoon-World-Studio)"

MOOD_QUERIES = {
    "playful":   "pizzicato song",
    "pizzicato": "pizzicato",
    "comedy":    "playful cartoon music loop",
    "sneaky":    "sneaky mystery loop",
    "upbeat":    "upbeat background loop",
    "epic":      "epic orchestral music",
    "cinematic": "cinematic orchestral background",
    "mystery":   "mystery dark ambient music",
    "lofi":      "lofi chill beat loop",
    "ambient":   "ambient background music",
}


def _curl_json(url: str) -> dict:
    r = subprocess.run(
        ["curl", "-sS", "-L", "--retry", "4", "--retry-all-errors", "-H", f"User-Agent: {UA}", url],
        capture_output=True,
    )
    if r.returncode != 0:
        raise RuntimeError(f"curl failed ({r.returncode}): {r.stderr.decode('utf-8', 'replace')}")
    return json.loads(r.stdout.decode("utf-8", "ignore"))


def _curl_download(url: str, dst: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    r = subprocess.run(
        ["curl", "-sS", "-L", "--fail", "--retry", "5", "--retry-all-errors", "-H", f"User-Agent: {UA}", url, "-o", dst],
        capture_output=True,
    )
    if r.returncode != 0 or not os.path.isfile(dst) or os.path.getsize(dst) < 4096:
        raise RuntimeError(f"Download failed for {url}: {r.stderr.decode('utf-8', 'replace')}")


def _probe_dur(path: str) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", path],
        capture_output=True, text=True,
    )
    try:
        return round(float(r.stdout.strip()), 2)
    except Exception:
        return 0.0


def music_search(query: str, mood: str = "", license_mode: str = "cc0", min_duration_sec: float = 15.0, limit: int = 8) -> list[dict]:
    q = query.strip() or MOOD_QUERIES.get(mood.lower(), "upbeat background loop")
    params = {"q": q, "page_size": str(max(20, limit * 3))}
    if license_mode == "cc0":
        params["license"] = "cc0"
    else:
        params["license_type"] = "commercial"

    url = "https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode(params)
    data = _curl_json(url)
    results = []
    for item in data.get("results", []):
        dur_s = round(float(item.get("duration") or 0) / 1000.0, 1)
        if dur_s < min_duration_sec:
            continue
        audio_url = item.get("url") or ""
        if not audio_url:
            continue
        results.append({
            "id": item.get("id", ""),
            "title": item.get("title", "Untitled"),
            "creator": item.get("creator", "Unknown"),
            "license": item.get("license", "cc0"),
            "duration_sec": dur_s,
            "url": audio_url,
            "source_url": item.get("foreign_landing_url", ""),
            "tags": [t.get("name", "") for t in (item.get("tags") or [])[:6]],
        })
        if len(results) >= limit:
            break
    return results


def music_download(url: str, title: str = "bgm_track", creator: str = "", license_str: str = "cc0", source_url: str = "", out_dir: str = "music") -> dict:
    slug = re.sub(r"[^a-z0-9]+", "_", title.lower()).strip("_")[:48] or "bgm_track"
    ext = ".ogg" if url.lower().endswith(".ogg") else ".wav" if url.lower().endswith(".wav") else ".mp3"
    os.makedirs(out_dir, exist_ok=True)
    dst = os.path.abspath(os.path.join(out_dir, f"{slug}{ext}"))
    if not (os.path.isfile(dst) and os.path.getsize(dst) > 4096):
        _curl_download(url, dst)
    dur_s = _probe_dur(dst)

    cred_p = os.path.join(out_dir, "credits.json")
    creds = []
    if os.path.isfile(cred_p):
        try:
            with open(cred_p, encoding="utf-8") as fh:
                creds = json.load(fh)
        except Exception:
            creds = []
    entry = {"file": os.path.basename(dst), "title": title, "creator": creator, "license": license_str, "source": source_url or url}
    creds = [c for c in creds if c.get("file") != entry["file"]] + [entry]
    with open(cred_p, "w", encoding="utf-8") as fh:
        json.dump(creds, fh, indent=2, ensure_ascii=False)

    return {"localPath": dst, "title": title, "duration_sec": dur_s, "license": license_str, "creator": creator}


def music_pick_by_mood(mood: str = "playful", out_dir: str = "music", min_duration_sec: float = 20.0) -> dict:
    q = MOOD_QUERIES.get(mood.lower(), mood)
    hits = music_search(q, mood=mood, license_mode="cc0", min_duration_sec=min_duration_sec, limit=5)
    if not hits:
        hits = music_search("background loop", license_mode="cc0", min_duration_sec=15.0, limit=5)
    if not hits:
        raise RuntimeError(f"No CC0 background music found for mood '{mood}'")
    pick = hits[0]
    res = music_download(
        pick["url"], title=pick["title"], creator=pick["creator"],
        license_str=pick["license"], source_url=pick["source_url"], out_dir=out_dir,
    )
    res["mood"] = mood
    return res


# ---------------- Minimal Standard MCP JSON-RPC 2.0 Stdio Server ----------------
TOOLS = [
    {
        "name": "music_search",
        "description": "Search free CC0 / commercial background music tracks via Openverse (zero API key). Always pair downloaded BGM with sidechain audio ducking under voiceovers.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Keywords (e.g. 'pizzicato', 'upbeat loop', 'epic orchestral')"},
                "mood": {"type": "string", "description": "Optional mood preset: playful, pizzicato, comedy, sneaky, upbeat, epic, cinematic, mystery, lofi, ambient"},
                "license": {"type": "string", "enum": ["cc0", "commercial"], "default": "cc0"},
                "min_duration_sec": {"type": "number", "default": 15},
                "limit": {"type": "integer", "default": 6},
            },
        },
    },
    {
        "name": "music_download",
        "description": "Download a background music track URL from music_search into a local folder and record CC0 attribution in credits.json.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "url": {"type": "string"},
                "title": {"type": "string"},
                "creator": {"type": "string"},
                "license": {"type": "string", "default": "cc0"},
                "source_url": {"type": "string"},
                "out_dir": {"type": "string", "default": "music"},
            },
            "required": ["url"],
        },
    },
    {
        "name": "music_pick_by_mood",
        "description": "One-shot mood picker: finds and downloads the top verified CC0 background music track (>=20s) for a story mood.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "mood": {"type": "string", "description": "playful, pizzicato, comedy, sneaky, upbeat, epic, cinematic, mystery, lofi, ambient"},
                "out_dir": {"type": "string", "default": "music"},
                "min_duration_sec": {"type": "number", "default": 20},
            },
            "required": ["mood"],
        },
    },
    {
        "name": "music_list_moods",
        "description": "List available CC0 background music mood presets.",
        "inputSchema": {"type": "object", "properties": {}},
    },
]


def _send(obj: dict):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def run_mcp_stdio():
    for raw in sys.stdin:
        raw = raw.strip()
        if not raw:
            continue
        try:
            req = json.loads(raw)
        except Exception:
            continue
        mid = req.get("id")
        method = req.get("method", "")
        params = req.get("params") or {}

        if method == "initialize":
            _send({
                "jsonrpc": "2.0", "id": mid,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "ag-music", "version": "1.0.0"},
                },
            })
        elif method == "notifications/initialized":
            continue
        elif method == "tools/list":
            _send({"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}})
        elif method == "tools/call":
            tname = params.get("name")
            args = params.get("arguments") or {}
            try:
                if tname == "music_search":
                    out = music_search(
                        args.get("query", ""), args.get("mood", ""),
                        args.get("license", "cc0"), float(args.get("min_duration_sec", 15)), int(args.get("limit", 6)),
                    )
                elif tname == "music_download":
                    out = music_download(
                        args["url"], args.get("title", "bgm_track"), args.get("creator", ""),
                        args.get("license", "cc0"), args.get("source_url", ""), args.get("out_dir", "music"),
                    )
                elif tname == "music_pick_by_mood":
                    out = music_pick_by_mood(args.get("mood", "playful"), args.get("out_dir", "music"), float(args.get("min_duration_sec", 20)))
                elif tname == "music_list_moods":
                    out = MOOD_QUERIES
                else:
                    raise ValueError(f"Unknown tool: {tname}")
                _send({"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": json.dumps(out, indent=2)}]}})
            except Exception as exc:
                _send({"jsonrpc": "2.0", "id": mid, "result": {"isError": True, "content": [{"type": "text", "text": str(exc)}]}})
        elif mid is not None:
            _send({"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Method not found: {method}"}})


def main() -> int:
    if len(sys.argv) > 1 and sys.argv[1] == "--cli":
        ap = argparse.ArgumentParser(description="ag-music CLI")
        sub = ap.add_subparsers(dest="cmd", required=True)
        ps = sub.add_parser("search")
        ps.add_argument("--query", default="")
        ps.add_argument("--mood", default="")
        ps.add_argument("--limit", type=int, default=6)
        pp = sub.add_parser("pick")
        pp.add_argument("--mood", default="playful")
        pp.add_argument("--out", default="music")
        a = ap.parse_args(sys.argv[2:])
        if a.cmd == "search":
            print(json.dumps(music_search(a.query, a.mood, limit=a.limit), indent=2))
        elif a.cmd == "pick":
            print(json.dumps(music_pick_by_mood(a.mood, a.out), indent=2))
        return 0
    run_mcp_stdio()
    return 0


if __name__ == "__main__":
    sys.exit(main())
