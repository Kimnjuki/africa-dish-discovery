// Serves dist/ and can switch sw.js between the old behaviour (waits) and the new one (takes over).
import { createServer } from "node:http"; import { existsSync, readFileSync, statSync } from "node:fs"; import { extname, join } from "node:path";
const fresh = readFileSync("dist/sw.js", "utf8");
const old = fresh.replace(/self\.skipWaiting\(\)/, 'self.addEventListener("message",e=>{e.data&&"SKIP_WAITING"===e.data.type&&self.skipWaiting()})').replace(/,\w+\.clientsClaim\(\)/, "");
if (old === fresh || /clientsClaim\(\)/.test(old)) throw new Error("could not build old variant");
let mode = "old"; const loads = [];
const T = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".txt": "text/plain" };
createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); const send = (b, t) => { r.writeHead(200, { "content-type": t, "cache-control": "no-store" }); r.end(b); };
  if (p === "/__mode/new") { mode = "new"; return send("new", "text/plain"); }
  if (p === "/__load") { loads.push(Date.now()); return send("ok", "text/plain"); }
  if (p === "/__loads") return send(JSON.stringify({ mode, count: loads.length, gaps: loads.slice(1).map((t, i) => t - loads[i]) }), "application/json");
  if (p === "/sw.js") return send(mode === "old" ? old : fresh, "text/javascript");
  let f = join("dist", p); if (!existsSync(f) || statSync(f).isDirectory()) f = "dist/index.html";
  let b = readFileSync(f); if (f.endsWith("index.html")) b = String(b).replace("<head>", '<head><script>fetch("/__load?"+Math.random())</script>'); send(b, T[extname(f)] || "application/octet-stream");
}).listen(4299, () => console.log("ready"));
