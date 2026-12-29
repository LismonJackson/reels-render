// node tools/fast_bench.mjs <worldId> '<quality json>' [glMode]  -> prints ms per frame
import { createRequire } from "node:module"; import path from "node:path"; import fs from "node:fs"; import http from "node:http"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)); const eng = path.resolve(here, "..", "engine");
const require = createRequire(path.join(eng, "package.json"));
const esbuild = require("esbuild"); const puppeteer = require("puppeteer-core");
const [id = "bench", qjson = "{}", glMode = "swiftshader"] = process.argv.slice(2);
const q = { w: 720, h: 1280, outW: 1080, outH: 1920, ...JSON.parse(qjson) };
await esbuild.build({ entryPoints: [path.join(eng, "fast/driver.ts")], bundle: true, outfile: path.join(eng, "fast/dist/driver.js"), format: "iife", target: "chrome120",
  alias: { remotion: path.join(eng, "fast/shim-remotion.ts") }, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const mime = { ".js": "text/javascript", ".json": "application/json", ".html": "text/html", ".png": "image/png", ".jpg": "image/jpeg", ".gltf": "model/gltf+json", ".glb": "model/gltf-binary", ".bin": "application/octet-stream", ".woff2": "font/woff2" };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = u === "/" ? null : u.startsWith("/public/") ? path.join(eng, u) : path.join(eng, "fast/dist", u);
  if (!f) { res.writeHead(200, { "content-type": "text/html" }); res.end('<!doctype html><html><body style="margin:0;background:#000"><script src="/driver.js"></script></body></html>'); return; }
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { "content-type": mime[path.extname(f)] ?? "application/octet-stream" }); res.end(b); } });
}).listen(0, "127.0.0.1"); await new Promise((r) => srv.once("listening", r)); const port = srv.address().port;
const glArgs = { swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], egl: ["--use-gl=angle", "--use-angle=gl-egl"], gl: ["--use-gl=angle", "--use-angle=gl"], vulkan: ["--use-angle=vulkan", "--enable-features=Vulkan"] }[glMode];
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 600000,
  args: ["--no-sandbox", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-gpu-vsync", "--disable-dev-shm-usage", "--no-proxy-server", ...glArgs, `--window-size=${q.outW},${q.outH}`] });
const page = await browser.newPage(); page.on("pageerror", (e) => console.log("PAGEERR", e.message)); page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:${port}/`);
const info = await page.evaluate(() => { const c = document.createElement("canvas"); const g = c.getContext("webgl2"); const e = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); });
const t0 = Date.now(); await page.evaluate((id, q) => fastInit(id, q), id, q); const init = Date.now() - t0;
const ms = []; for (let i = 0; i < 8; i++) ms.push(await page.evaluate((t) => fastTime(t), 1 + i / 12.5));
const t1 = Date.now(); let bytes = 0; for (let i = 0; i < 4; i++) bytes += (await page.evaluate((t) => fastFrame(t, t), 2 + i / 12.5)).length; const full = (Date.now() - t1) / 4;
const b64 = await page.evaluate((t) => fastFrame(t, t), 4); fs.writeFileSync(path.join(eng, "out", `fb_${glMode}_${q.w}.jpg`), Buffer.from(b64, "base64"));
console.log(JSON.stringify({ gl: glMode, renderer: info.slice(0, 60), q: qjson, init_ms: init, first_ms: Math.round(ms[0]), steady_ms: Math.round(ms.slice(2).reduce((a, b) => a + b, 0) / 6), with_jpeg_ms: Math.round(full), jpeg_kb: Math.round(bytes / 4 * 0.75 / 1024) }));
await browser.close(); srv.close();
