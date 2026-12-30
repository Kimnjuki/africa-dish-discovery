import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const audit = JSON.parse(readFileSync("output/image-relevance-audit.json", "utf8"));
const fragileHosts = new Set([
  "encrypted-tbn0.gstatic.com",
  "cdn.tasteatlas.com",
  "images.rawpixel.com",
  "i.pinimg.com",
  "blogger.googleusercontent.com",
  "www.diversityplus.com",
  "img.magnific.com",
  "www.tasteatlas.com",
  "thumbs.dreamstime.com",
]);
const rows = (audit.hotlinks || []).filter((h) => fragileHosts.has(h.host));
mkdirSync("tmp/fragile-heroes", { recursive: true });
const downloads = [];
for (const row of rows) {
  try {
    const res = await fetch(row.image_url, { redirect: "follow" });
    const buf = Buffer.from(await res.arrayBuffer());
    const ext = (res.headers.get("content-type") || "").includes("png") ? "png" : "jpg";
    const file = resolve("tmp/fragile-heroes", `${row.slug}.${ext}`);
    writeFileSync(file, buf);
    downloads.push({ slug: row.slug, name: row.name, country: row.country, host: row.host, status: res.status, bytes: buf.length, file });
  } catch (err) {
    downloads.push({ slug: row.slug, error: String(err) });
  }
}
writeFileSync("output/fragile-heroes-download.json", JSON.stringify(downloads, null, 2));
console.log(JSON.stringify({ count: downloads.length, downloads }, null, 2));
