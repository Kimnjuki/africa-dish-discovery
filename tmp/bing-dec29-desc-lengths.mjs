import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const meta = (html) => {
  const m = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  return m ? decode(m[1]) : null;
};

const csv = readFileSync("C:/Users/Administrator/Downloads/www.ladhaquest.com_FailingUrls_12_29_2026.csv", "utf8");
const urls = [...new Set(csv.match(/https?:\/\/[^\s",]+/g) || [])];
console.log(`== LIVE (${urls.length} reported URLs)`);
for (const u of urls) {
  const res = await fetch(u, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" } });
  const d = meta(await res.text());
  console.log(res.status, d === null ? "none" : d.length, u, res.headers.get("location") || "", "|", d ?? "");
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name === "index.html" ? [join(dir, e.name)] : []
  );
const buckets = {};
const short = [];
for (const f of walk("public")) {
  const html = readFileSync(f, "utf8");
  const path = relative("public", f).replace(/\\/g, "/").replace(/\/?index\.html$/, "");
  const section = path.split("/")[0] || "(root)";
  const d = meta(html);
  const b = (buckets[section] ??= { pages: 0, none: 0, lt120: 0, "120-149": 0, "150-160": 0, gt160: 0 });
  b.pages += 1;
  if (d === null) b.none += 1;
  else if (d.length < 120) b.lt120 += 1;
  else if (d.length < 150) b["120-149"] += 1;
  else if (d.length <= 160) b["150-160"] += 1;
  else b.gt160 += 1;
  if (d === null || d.length < 120) short.push(`${d?.length ?? "none"} /${path} noindex=${/<meta[^>]+robots[^>]+noindex/i.test(html)} | ${d ?? ""}`);
}
console.log("== LOCAL shells by section");
console.table(Object.fromEntries(Object.entries(buckets).filter(([, b]) => b.pages > 1 || b.lt120 || b.none)));
console.log(`== LOCAL <120 or missing: ${short.length}`);
console.log(short.slice(0, 60).join("\n"));
