import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const audit = JSON.parse(readFileSync("output/image-relevance-audit.json", "utf8"));
mkdirSync("tmp/unsplash-reuse", { recursive: true });
const groups = (audit.unsplashReuseTop || []).slice(0, 8);
const report = [];
for (const g of groups) {
  const photo = String(g.key).replace("unsplash:", "");
  const url = `https://images.unsplash.com/photo-${photo}?w=800&q=60`;
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = resolve("tmp/unsplash-reuse", `${photo}.jpg`);
  writeFileSync(dest, buf);
  report.push({
    photo,
    count: g.count,
    recipes: g.recipes,
    http: res.status,
    bytes: buf.length,
    type: res.headers.get("content-type"),
    file: dest,
  });
}
writeFileSync("output/unsplash-reuse-download.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
