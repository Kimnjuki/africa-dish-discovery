import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (["recipe", "dish", "story"].includes(e.name) && d === "public" ? [] : walk(join(d, e.name))) : e.name === "index.html" ? [join(d, e.name)] : []);
const heads = {};
for (const f of walk("public")) {
  const p = "/" + relative("public", f).split(sep).slice(0, -1).join("/");
  const h = readFileSync(f, "utf8");
  const lds = [...h.matchAll(/<script type="application\/ld\+json"([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => { const o = JSON.parse(m[2]); return (o["@graph"] || [o]).map((x) => x["@type"] + (x.dateModified ? "@" + x.dateModified : "") + (x.datePublished ? "^" + x.datePublished : "")).join("+"); });
  const main = h.match(/<main>([\s\S]*?)<\/main>/)?.[1] || "";
  for (const m of main.matchAll(/<h2>([^<]*)<\/h2>\s*(<ul>\s*<li><a)?/g)) if (m[2]) heads[m[1].replace(/Popular .* dishes/, "Popular X dishes").replace(/explore .* cooking/, "explore X")] = (heads[m[1].replace(/Popular .* dishes/, "Popular X dishes").replace(/explore .* cooking/, "explore X")] || 0) + 1;
  if (!p.startsWith("/country/") || p.endsWith("kenya")) console.log(p, /content="noindex/.test(h) ? "NOINDEX" : "", main.length, lds.join(" "), (h.match(/article:[a-z_]+/g) || []).join(","));
}
console.log(heads);
const r = readFileSync("public/recipe/chapati/index.html", "utf8");
console.log(r.slice(r.indexOf("<body")).replace(/<script type="application\/json"[\s\S]*?<\/script>/, "[json]").slice(0, 9000));
console.log(r.match(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g).map((s) => s.slice(0, 600)));
