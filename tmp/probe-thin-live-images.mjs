import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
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
const slugs = [
  "wali-wa-nazi-tanzania",
  "zanzibar-pizza-tanzania",
  "cassava-groundnut-uganda",
  "mkate-mayai",
  "mokopu-salad-lesotho",
  "boulou",
  "mofo-gasy-madagascar",
  "egyptian-spinach-stew",
  "egyptian-goulash-sweet",
  "djenkoum-benin",
];
mkdirSync("tmp/live-verify", { recursive: true });
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT slug, name, image_url FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
await c.end();
const out = [];
for (const row of rows) {
  const res = await fetch(row.image_url);
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = resolve("tmp/live-verify", `${row.slug}.jpg`);
  writeFileSync(dest, buf);
  out.push({
    slug: row.slug,
    image_url: row.image_url,
    http: res.status,
    type: res.headers.get("content-type"),
    bytes: buf.length,
    jpeg: buf[0] === 0xff && buf[1] === 0xd8,
  });
}
console.log(JSON.stringify(out, null, 2));
