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
mkdirSync("tmp/fragile-heroes", { recursive: true });
const slugs = [
  "mokopu-salad-lesotho",
  "boulou",
  "mofo-gasy-madagascar",
  "egyptian-spinach-stew",
  "egyptian-goulash-sweet",
  "djenkoum-benin",
];
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT slug, name, image_url, status, noindex FROM recipes WHERE slug = ANY($1::text[])`,
  [slugs]
);
await c.end();
const out = [];
for (const row of rows) {
  const res = await fetch(row.image_url);
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = resolve("tmp/fragile-heroes", `_live_${row.slug}.jpg`);
  writeFileSync(dest, buf);
  out.push({
    slug: row.slug,
    status: row.status,
    noindex: row.noindex,
    image_url: row.image_url,
    bytes: buf.length,
    http: res.status,
    type: res.headers.get("content-type"),
    file: dest,
  });
}
console.log(JSON.stringify(out, null, 2));
