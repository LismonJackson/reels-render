// Fast renderer for reels and worlds on machines without a GPU (software WebGL), resumable and parallel.
//
//   node tools/reel_render.mjs <reel id | world id> [options]
//     --stills 1,5.5,12      render these times (s) as JPEGs and a contact sheet instead of a video
//     --every 6              ... or one still every N seconds (plus one just after every shot cut with --cuts)
//     --cuts                 stills 0.6 s after every shot cut (best way to review a reel)
//     --plan                 draw nothing: print the caption position chosen for each shot
//     --cast a,b:prop,c      no reel id needed: a sheet of characters from engine/src/reel/characters.ts, each in six poses
//     --collide              draw nothing: list characters standing in the same space as an object (table, crate, wall)
//     --q draft|high         draft: 3D at 720x1280, scaled to 1080x1920 (default); high: 3D at 1080x1920
//     --fps 12.5|25|30|60    unique frames per second (default 12.5 = animation on twos; assemble blends that to 25).
//                            25 and 30 keep the characters on twos; 50 and 60 redraw them every frame
//     --workers N            parallel browsers (default: CPU count); each one is single-threaded
//     --from S --to S        only this time range
//     --out FILE             output mp4 (default engine/out/reels/<id>/video.mp4)
//     --no-captions          leave the caption overlay off
//   env: REEL_PIN=auto (one CPU core per browser; see chromeFor below), CHROME_PATH (browser binary), REEL_NO_BUILD=1 (reuse engine/fast/dist/driver.js), REEL_GL="--use-angle=..." (replace the
//        software-GL flags, e.g. on a machine with a GPU; the default software path is the tested one)
//
// Video is rendered in 8-second segments; finished segments are kept, so a stopped render resumes where it was.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import http from "node:http";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const eng = path.resolve(here, "..", "engine");
const require = createRequire(path.join(eng, "package.json"));
const esbuild = require("esbuild");
const puppeteer = require("puppeteer-core");

const argv = process.argv.slice(2);
const id0 = argv.find((a) => !a.startsWith("--"));
const opt = (k, d) => { const i = argv.indexOf("--" + k); return i < 0 ? d : argv[i + 1]; };
const flag = (k) => argv.includes("--" + k);
if (!id0 && !argv.includes("--cast")) { console.error("usage: node tools/reel_render.mjs <reel id | world id> [--stills ..|--cuts|--every N] [--q draft|high] [--fps 12.5|25|30|60] [--workers N]"); process.exit(2); }

const QUALITY = {
  still: { w: 540, h: 960, outW: 540, outH: 960, jpeg: 0.88, heroK: 1.1, shadow: 1024 },
  draft: { w: 720, h: 1280, outW: 1080, outH: 1920, jpeg: 0.93, heroK: 1.5, shadow: 1536 },
  high: { w: 1080, h: 1920, outW: 1080, outH: 1920, jpeg: 0.95, heroK: 2.0, shadow: 2048 },
};
const stillMode = flag("cuts") || opt("stills") !== undefined || opt("every") !== undefined;
const qName = opt("q", stillMode ? "still" : "draft");
const q = { ...QUALITY[qName], captions: !flag("no-captions"), ...(process.env.REEL_Q ? JSON.parse(process.env.REEL_Q) : {}) };   // REEL_Q='{"lens":false}' overrides single settings (for tests)
const fps = Number(opt("fps", "12.5"));
if (!stillMode) q.fps = fps; // stills keep the draft drawing rate
const workers = Math.max(1, Number(opt("workers", String(os.cpus().length))));

function findChrome() {
  const env = process.env.CHROME_PATH;
  const c = [env, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"].filter(Boolean);
  const hit = c.find((p) => fs.existsSync(p));
  if (!hit) throw new Error("Chrome not found: install Google Chrome or set CHROME_PATH");
  return hit;
}

async function bundle() {
  const out = path.join(eng, "fast/dist/driver.js");
  if (process.env.REEL_NO_BUILD && process.env.REEL_NO_BUILD !== "0" && fs.existsSync(out)) return out; // parallel jobs share one bundle built beforehand
  await esbuild.build({ entryPoints: [path.join(eng, "fast/driver.ts")], bundle: true, outfile: out, format: "iife", target: "chrome120",
    alias: { remotion: path.join(eng, "fast/shim-remotion.ts") }, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
  return out;
}
const MIME = { ".js": "text/javascript", ".json": "application/json", ".html": "text/html", ".png": "image/png", ".jpg": "image/jpeg", ".gltf": "model/gltf+json",
  ".glb": "model/gltf-binary", ".bin": "application/octet-stream", ".ttf": "font/ttf", ".woff2": "font/woff2", ".wav": "audio/wav" };
function serve() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split("?")[0]);
    if (u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end('<!doctype html><html><body style="margin:0;background:#000"><script src="/driver.js"></script></body></html>'); return; }
    const f = path.normalize(u.startsWith("/public/") ? path.join(eng, u) : path.join(eng, "fast/dist", u));
    if (!f.startsWith(eng)) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { "content-type": MIME[path.extname(f)] ?? "application/octet-stream" }); res.end(b); } });
  }).listen(0, "127.0.0.1");
  return new Promise((r) => srv.once("listening", () => r(srv)));
}
// REEL_PIN ties each browser to fixed CPU cores (Linux, needs taskset). The software renderer starts one thread per core it may use, so several
// browsers on a small machine otherwise fight over the same cores. REEL_PIN=auto: worker n gets core n; REEL_PIN=0-1 (a taskset list): all workers of
// this process get those cores.
function chromeFor(n) {
  const chrome = findChrome(), pin = process.env.REEL_PIN;
  if (!pin || n === undefined || process.platform !== "linux") return chrome;
  const cores = pin === "auto" ? String(n % os.cpus().length) : pin.replace(/[^0-9,-]/g, "");
  const w = path.join(os.tmpdir(), `reel-chrome-${process.pid}-${n}.sh`);
  fs.writeFileSync(w, `#!/bin/sh\nexec taskset -c ${cores} "${chrome}" "$@"\n`, { mode: 0o755 });
  return w;
}
async function openPage(port, worldId, label, n) {
  const browser = await puppeteer.launch({ executablePath: chromeFor(n), headless: true, protocolTimeout: 900000,
    args: ["--no-sandbox", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-gpu-vsync", "--disable-dev-shm-usage", "--no-proxy-server",
      ...(process.env.REEL_GL ? process.env.REEL_GL.split(" ") : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--disable-background-timer-throttling", `--window-size=${q.outW},${q.outH}`] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(`[${label}] PAGE ERROR: ${e.message}`));
  page.on("console", (m) => { const t = m.text(); if ((m.type() === "error" || m.type() === "warning" || m.type() === "warn") && !/404|GPU stall|WebGL-|Automatic fallback/.test(t)) console.error(`[${label}] ${m.type()}: ${t.slice(0, 400)}`); });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.evaluate((p) => { globalThis.__props = p; }, { post: { heroK: q.heroK, shadow: q.shadow } });
  const info = worldId ? await page.evaluate((id, q) => fastInit(id, q), worldId, q) : {};
  return { browser, page, info };
}

const js = await bundle();
const srv = await serve();
const port = srv.address().port;
if (opt("cast") !== undefined) { // a sheet of new characters, each in six poses (no reel needed)
  const { browser, page } = await openPage(port, null, "cast");
  const b64 = await page.evaluate((n) => fastCast(n), opt("cast").split(","));
  const out = opt("out", path.resolve(here, "..", "out", "cast_sheet.jpg")); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(b64, "base64"));
  console.log(`RESULT: PASS | cast sheet | ${out}`);
  await browser.close(); srv.close(); process.exit(0);
}
// a reel id is one that has a voice track in engine/public/reels/<id>/; anything else is a plain world id
const wid = id0.startsWith("reel-") ? id0 : fs.existsSync(path.join(eng, "public/reels", id0, "cues.json")) ? "reel-" + id0 : id0;
const probe = await openPage(port, wid, "probe");
const duration = probe.info.duration;
console.log(`graphics: ${probe.info.device ?? "?"}`);
const shots = probe.info.shots ?? [];
const slug = wid.replace(/^reel-/, "");
if (flag("plan")) { // draws nothing: prints where the captions will sit in each shot (centre, or beside a head, and how high)
  const sl = await probe.page.evaluate(() => fastSlots());
  const name = (s) => (s.two ? (s.cx > 0.5 ? "R" : "L") + (s.w < 0.55 ? "n" : "") : "C") + (s.cy === 0.745 ? "" : "@" + s.cy);
  const moved = sl.filter((s) => s.two || s.cy !== 0.745).length;
  console.log(`RESULT: PASS | ${slug} | ${sl.length} shots, captions moved off a head in ${moved} | ` + sl.map(name).join(" "));
  await probe.browser.close(); srv.close(); process.exit(0);
}
if (flag("collide")) { // draws nothing: lists characters that stand in the same space as an object (look at each with --stills <t>)
  const hits = await probe.page.evaluate((dbg) => { globalThis.__colDebug = dbg; return fastCollide(); }, flag("debug"));
  console.log(`RESULT: ${hits.length ? "CHECK" : "PASS"} | ${slug} | ${hits.length} overlap(s) between a character and an object`);
  for (const h of hits) console.log(`  ${String(h.t).padStart(6)} s  shot "${h.cue}": ${h.who} overlaps ${h.what} by ${h.overlap} m`);
  await probe.browser.close(); srv.close(); process.exit(0);
}
const outDir = path.join(eng, "out", "reels", slug);
fs.mkdirSync(outDir, { recursive: true });

if (stillMode) {
  let times = [];
  if (opt("stills") !== undefined) times = opt("stills").split(",").map(Number);
  if (opt("every") !== undefined) for (let t = 0.5; t < duration; t += Number(opt("every"))) times.push(Number(t.toFixed(2)));
  if (flag("cuts")) for (const s of shots) { times.push(Number((s + 0.6).toFixed(2))); }
  if (flag("cuts")) for (let i = 0; i < shots.length; i++) { const e = i + 1 < shots.length ? shots[i + 1] : duration; if (e - shots[i] > 5) times.push(Number((e - 0.5).toFixed(2))); }
  times = [...new Set(times)].filter((t) => t >= 0 && t < duration + 0.01).sort((a, b) => a - b);
  const dir = path.join(outDir, "stills"); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < times.length; i++) {
    const b64 = await probe.page.evaluate((t) => fastFrame(t, t), times[i]);
    fs.writeFileSync(path.join(dir, `s${String(i).padStart(3, "0")}.jpg`), Buffer.from(b64, "base64"));
  }
  await probe.browser.close(); srv.close();
  const sheet = opt("sheet", path.join(outDir, "sheet.jpg"));
  const cols = Math.min(times.length, Number(opt("cols", "6"))), rows = Math.ceil(times.length / cols), tw = Number(opt("tile", "300"));
  const label = times.map((t, i) => `${i}:${t}`).join(" ");
  spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", "1", "-i", path.join(dir, "s%03d.jpg"), "-vf", `scale=${tw}:-1,tile=${cols}x${rows}:padding=4:color=white`, "-frames:v", "1", "-q:v", "4", sheet], { stdio: "inherit" });
  console.log(`RESULT: PASS | ${times.length} stills in ${((Date.now() - t0) / 1000).toFixed(1)} s | ${sheet}\ntimes: ${label}\nduration ${duration.toFixed(1)} s, ${shots.length} shots at ${shots.map((s) => s.toFixed(1)).join(", ")}`);
  process.exit(0);
}

// ---------------------------------------------------------------- video
await probe.browser.close();
const from = Number(opt("from", "0")), to = Math.min(duration, Number(opt("to", String(duration))));
const f0 = Math.round(from * fps), f1 = Math.ceil(to * fps);
const SEG = Math.round(8 * fps);
const segDir = path.join(outDir, `seg_${qName}_${fps}`);
const key = crypto.createHash("sha1").update(fs.readFileSync(js)).update(JSON.stringify(q)).update(fs.existsSync(path.join(eng, "public/reels", slug, "cues.json")) ? fs.readFileSync(path.join(eng, "public/reels", slug, "cues.json")) : "")
  .update(fs.existsSync(path.join(eng, "public/reels", slug, "words.json")) ? fs.readFileSync(path.join(eng, "public/reels", slug, "words.json")) : "").update(`${f0}-${f1}`).digest("hex");
if (!fs.existsSync(path.join(segDir, key))) { fs.rmSync(segDir, { recursive: true, force: true }); fs.mkdirSync(segDir, { recursive: true }); fs.writeFileSync(path.join(segDir, key), ""); }
const segs = []; for (let a = f0; a < f1; a += SEG) segs.push([a, Math.min(f1, a + SEG)]);
const segFile = (i) => path.join(segDir, `seg_${String(i).padStart(4, "0")}.mp4`);
let next = 0, done = 0; const tStart = Date.now(); let rendered = 0;
const todo = segs.map((_, i) => i).filter((i) => !fs.existsSync(segFile(i)));
console.log(`${wid}: ${duration.toFixed(1)} s, frames ${f0}-${f1} @ ${fps} fps, ${segs.length} segments (${segs.length - todo.length} already done), ${workers} worker(s), quality ${qName}`);

async function worker(n) {
  if (next >= todo.length) return;
  const { browser, page } = await openPage(port, wid, "w" + n, n);
  while (next < todo.length) {
    const i = todo[next++], [a, b] = segs[i], part = segFile(i) + ".part.mp4";
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-",
      // JPEG frames are full-range BT.601. Convert here, explicitly, to what phones and Instagram expect (limited-range BT.709) and say so in
      // the file: newer ffmpeg versions no longer do the range conversion by themselves and would write a full-range video.
      "-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p",
      "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-r", String(fps), "-movflags", "+faststart", part], { stdio: ["pipe", "inherit", "inherit"] });
    const closed = new Promise((r) => ff.on("close", r));
    for (let f = a; f < b; f++) {
      const b64 = await page.evaluate((t) => fastFrame(t, t), f / fps);
      if (!ff.stdin.write(Buffer.from(b64, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
      rendered++;
    }
    ff.stdin.end(); const code = await closed;
    if (code !== 0) throw new Error(`ffmpeg failed on segment ${i}`);
    fs.renameSync(part, segFile(i)); done++;
    const el = (Date.now() - tStart) / 1000, left = (todo.length - done) * (el / done);
    console.log(`  segment ${i + 1}/${segs.length} done | ${(rendered / el).toFixed(2)} frames/s | about ${Math.ceil(left / 60)} min left`);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: Math.min(workers, Math.max(1, todo.length)) }, (_, n) => worker(n)));
srv.close();
const list = path.join(segDir, "list.txt");
fs.writeFileSync(list, segs.map((_, i) => `file '${segFile(i).replace(/'/g, "'\\''")}'`).join("\n"));
const out = opt("out", path.join(outDir, "video.mp4"));
const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", out], { stdio: "inherit" });
if (r.status !== 0) process.exit(1);
console.log(`RESULT: PASS | ${out} | ${((f1 - f0) / fps).toFixed(1)} s @ ${fps} fps | ${((Date.now() - tStart) / 60000).toFixed(1)} min`);
process.exit(0);
