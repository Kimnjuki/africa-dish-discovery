/**
 * Checks status codes on a running site: real 404s, every React route, sitemap URLs and redirects.
 * Usage: node scripts/check-http-routes.mjs [baseUrl] [--sample=N]
 */
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const base = (process.argv.find((a) => /^https?:/.test(a)) || "http://127.0.0.1:8080").replace(/\/$/, "");
const sample = Number(process.argv.find((a) => a.startsWith("--sample="))?.split("=")[1]) || Infinity;
const SITE = "https://www.ladhaquest.com";
const pick = (list) => (list.length <= sample ? list : Array.from({ length: sample }, (_, i) => list[Math.floor((i * list.length) / sample)]));

const conf = readFileSync(resolve(root, "nginx.conf"), "utf8");
const app = readFileSync(resolve(root, "src/App.tsx"), "utf8");
const spaBlock = conf.split("# BEGIN_AUTO_SPA_ROUTES")[1]?.split("# END_AUTO_SPA_ROUTES")[0] || "";
const spa = new Map([...spaBlock.matchAll(/^\s+(\/\S+) (public|private);/gm)].map((m) => [m[1], m[2]]));
const redirects = new Map([...conf.matchAll(/^\s+(\/\S+?)\s+((?:\/|https:)\S*?);/gm)].map((m) => [m[1], m[2]]));
const gone = new Set([...conf.matchAll(/^\s+(\/\S+?)\s+1;/gm)].map((m) => m[1]));
const sitemap = readdirSync(resolve(root, "public")).filter((f) => /^sitemap-.*\.xml$/.test(f))
  .flatMap((f) => [...readFileSync(resolve(root, "public", f), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(SITE, "") || "/"));

const cases = [];
const expect = (path, status, extra = {}) => cases.push({ path, status: [status].flat(), ...extra });
for (const p of ["/this-does-not-exist", "/recipe/this-does-not-exist", "/country/this-does-not-exist", "/guides/this-does-not-exist", "/best/this-does-not-exist", "/blog/this-does-not-exist", "/admin/this-does-not-exist", "/recipe-index-nope", "/404.html"]) expect(p, 404, { body: "Page not found" });
expect("/", 200);
for (const [, p] of app.matchAll(/<Route\s+path="(\/[^"]+)"/g)) {
  if (redirects.has(p) || gone.has(p)) continue;
  if (p.includes(":")) {
    if (/^\/(creators|shared-meal-plan)\//.test(p)) expect(p.replace(/:.*/, "sample"), 200, { noindex: p.startsWith("/shared") });
    continue;
  }
  expect(p, 200, { noindex: spa.get(p) === "private" });
}
expect("/auth/callback?code=x", 200, { noindex: true });
expect("/recipe-index?q=jollof", 200);
expect("/contact?subject=x", 200, { noindex: true });
for (const p of pick(sitemap)) expect(p, 200);
for (const [from] of pick([...redirects])) if (!gone.has(from)) expect(from, 301);

const failures = [];
let next = 0;
async function worker() {
  while (next < cases.length) {
    const c = cases[next++];
    try {
      const url = base + (/%[0-9a-f]{2}/i.test(c.path) ? c.path : encodeURI(c.path));
      const r = await fetch(url, { method: c.body ? "GET" : "HEAD", redirect: "manual" });
      if (!c.status.includes(r.status)) failures.push(`${c.path}: ${r.status}, expected ${c.status.join("/")}`);
      else if (c.noindex && !/noindex/.test(r.headers.get("x-robots-tag") || "")) failures.push(`${c.path}: missing noindex header`);
      else if (c.body && !(await r.text()).includes(c.body)) failures.push(`${c.path}: 404 page body missing`);
    } catch (e) { failures.push(`${c.path}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
console.log(`checked ${cases.length} URLs on ${base}, ${failures.length} failed`);
for (const f of failures.slice(0, 60)) console.log("  " + f);
if (failures.length) process.exit(1);
