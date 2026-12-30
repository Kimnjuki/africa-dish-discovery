import { existsSync, readFileSync } from "node:fs";
const ua = { "User-Agent": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" };
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const meta = (h) => decode((h.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || "");
const urls = readFileSync("output/bing-dec29-indexnow.txt", "utf8").split(/\r?\n/).filter(Boolean);
const results = new Array(urls.length);
let next = 0;
async function worker() {
  while (next < urls.length) {
    const i = next++;
    for (let t = 0; t < 3; t++) {
      try {
        const res = await fetch(urls[i], { headers: ua, redirect: "manual", signal: AbortSignal.timeout(20000) });
        const html = await res.text();
        const d = meta(html);
        const slug = decodeURIComponent(urls[i].split("/recipe/")[1]);
        const file = `public/recipe/${slug}/index.html`;
        results[i] = { url: urls[i], status: res.status, len: d.length, d, loc: res.headers.get("location") || "", same: existsSync(file) ? meta(readFileSync(file, "utf8")) === d : null };
        if (res.status < 500 && res.status !== 429) break;
      } catch (e) {
        results[i] = { url: urls[i], status: String(e.name), len: 0, d: "", loc: "", same: null };
      }
      await new Promise((r) => setTimeout(r, 1000 * (t + 1)));
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
console.log("== Bing's 12");
for (const r of results.slice(0, 12)) console.log(r.status, r.len, r.url.split("/recipe/")[1], r.loc && `→ ${r.loc}`, "|", r.d);
const count = (f) => results.filter(f).length;
console.log("== all", {
  urls: results.length,
  ok200: count((r) => r.status === 200),
  redirects: count((r) => r.status === 301),
  other: count((r) => r.status !== 200 && r.status !== 301),
  lt120: count((r) => r.status === 200 && r.len < 120),
  "120-149": count((r) => r.status === 200 && r.len >= 120 && r.len < 150),
  "150-160": count((r) => r.status === 200 && r.len >= 150 && r.len <= 160),
  gt160: count((r) => r.status === 200 && r.len > 160),
  differsFromBuild: count((r) => r.status === 200 && r.same === false),
});
for (const r of results.filter((r) => (r.status !== 200 && r.status !== 301) || (r.status === 200 && (r.len < 120 || r.len > 160 || r.same === false))).slice(0, 15)) console.log(r.status, r.len, r.url, "|", r.d);
