// Static server that mimics nginx: /recipe/* from public/ (404 when missing), everything else dist/ then SPA. gzip.
// node serve.mjs <port> [root]   (root holds dist/ and public/)
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, extname, resolve } from "node:path";
const port = Number(process.argv[2]), root = resolve(process.argv[3] || ".");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".txt": "text/plain", ".xml": "application/xml" };
const cache = new Map();
const file = (p) => (existsSync(p) && statSync(p).isFile() ? p : null);
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let f = path.startsWith("/recipe/") ? file(join(root, "public", path, "index.html")) : file(join(root, "dist", path)) || file(join(root, "dist", path, "index.html")) || (extname(path) ? null : join(root, "dist", "index.html"));
  if (!f) { res.writeHead(404); return res.end("404"); }
  const type = types[extname(f)] || "application/octet-stream";
  let body = cache.get(f);
  if (!body) { body = readFileSync(f); if (/text|javascript|json|xml|svg/.test(type)) body = { gz: gzipSync(body) }; cache.set(f, body); }
  const h = { "content-type": type, "cache-control": path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache" };
  if (body.gz) { h["content-encoding"] = "gzip"; h["content-length"] = body.gz.length; res.writeHead(200, h); return res.end(body.gz); }
  h["content-length"] = body.length; res.writeHead(200, h); res.end(body);
}).listen(port, () => console.log("serving", root, "on", port));
