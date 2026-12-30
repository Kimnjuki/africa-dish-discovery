import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const WEAK = [
  "encrypted-tbn0.gstatic.com",
  "cdn.tasteatlas.com",
  "images.rawpixel.com",
  "i.pinimg.com",
  "blogger.googleusercontent.com",
  "www.diversityplus.com",
  "img.magnific.com",
  "thumbs.dreamstime.com",
  "www.dreamstime.com",
];
mkdirSync("tmp/fragile-heroes", { recursive: true });
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT slug, name, country, summary, image_url
   FROM recipes
   WHERE status = 'published' AND COALESCE(noindex, false) = false
   ORDER BY country, name`
);
await c.end();
const fragile = rows.filter((r) => {
  try {
    return WEAK.includes(new URL(r.image_url).hostname);
  } catch {
    return false;
  }
});
const downloaded = [];
for (const row of fragile) {
  const res = await fetch(row.image_url);
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = (res.headers.get("content-type") || "").includes("webp") ? "webp" : "jpg";
  const dest = resolve("tmp/fragile-heroes", `${row.slug}.${ext}`);
  writeFileSync(dest, buf);
  downloaded.push({
    slug: row.slug,
    name: row.name,
    country: row.country,
    host: new URL(row.image_url).hostname,
    http: res.status,
    type: res.headers.get("content-type"),
    bytes: buf.length,
    file: dest,
    summary: String(row.summary || "").slice(0, 180),
  });
}
writeFileSync("output/remaining-fragile-hosts.json", JSON.stringify(downloaded, null, 2));
console.log(JSON.stringify({ count: downloaded.length, downloaded }, null, 2));
