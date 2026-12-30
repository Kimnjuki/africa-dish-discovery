import { readFileSync, existsSync, statSync } from "node:fs";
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

const files = [
  "tmp/repair-candidates/Samosa_plate.jpg",
  "tmp/repair-candidates/Ethiopian_Sambusa.jpg",
  "tmp/repair-candidates/Samosa_chutney.jpg",
  "tmp/repair-candidates/Akamu.jpg",
  "tmp/repair-candidates/Koko_cooked.jpg",
  "tmp/repair-candidates/Akamu_akara.jpg",
  "tmp/repair-candidates/Koba.jpg",
  "tmp/repair-candidates/Coconut_rice_fish.jpg",
  "tmp/repair-candidates/Lamb_stew.jpg",
  "tmp/repair-candidates/Oha_soup.jpg",
  "tmp/repair-candidates/Oha_garri.jpg",
  "tmp/repair-candidates/Oha_mkpafere.jpg",
  "tmp/repair-candidates/Banga_Soup.jpg",
];

for (const f of files) {
  if (!existsSync(f)) {
    console.log(JSON.stringify({ f, missing: true }));
    continue;
  }
  const buf = readFileSync(f);
  console.log(JSON.stringify({
    f,
    bytes: buf.length,
    jpeg: buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  }));
}

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const r = await c.query(`
  SELECT slug, image_url FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND (
      image_url ILIKE '%samosa%'
      OR image_url ILIKE '%sambusa%'
      OR image_url ILIKE '%sambo%'
      OR image_url ILIKE '%akamu%'
      OR image_url ILIKE '%ogi%'
      OR image_url ILIKE '%koko%'
      OR image_url ILIKE '%koba%'
      OR image_url ILIKE '%coconut%rice%'
      OR image_url ILIKE '%lamb%stew%'
      OR image_url ILIKE '%oha%'
      OR image_url ILIKE '%banga%'
      OR slug IN (
        'sambos-madagascar','ogi-akamu-nigeria','ogi-nigeria','sambusa',
        'koko-porridge-nigeria-nigeria','koba-akondro-madagascar',
        'mtsolola-mwana-comoros','mtsolola-comoros','oha-soup-nigeria',
        'oha-seed-sauce-nigeria','banga-soup-nigeria'
      )
    )
  ORDER BY slug
`);
await c.end();
console.log("REUSE");
console.log(JSON.stringify(r.rows, null, 2));
