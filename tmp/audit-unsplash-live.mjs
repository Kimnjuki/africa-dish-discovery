import { readFileSync, writeFileSync } from "node:fs";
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

const mismatch = JSON.parse(readFileSync("output/unsplash-mismatch-copy.json", "utf8"));
const slugs = mismatch.map((r) => r.slug);

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const census = await c.query(`
  SELECT
    COUNT(*) FILTER (WHERE status = 'published' AND COALESCE(noindex, false) = false)::int AS published,
    COUNT(*) FILTER (WHERE status = 'published' AND COALESCE(noindex, false) = false AND image_url ILIKE '%images.unsplash.com%')::int AS unsplash_heroes
  FROM recipes
`);

const remaining = await c.query(
  `SELECT slug, name, country, left(coalesce(summary,''), 180) AS summary, image_url
   FROM recipes
   WHERE slug = ANY($1::text[])
     AND status = 'published' AND COALESCE(noindex, false) = false
     AND image_url ILIKE '%images.unsplash.com%'
   ORDER BY slug`,
  [slugs]
);

const reuse = await c.query(`
  SELECT
    substring(image_url from 'photo-[0-9]+-[a-z0-9]+') AS photo,
    COUNT(*)::int AS n,
    array_agg(slug ORDER BY slug) AS slugs
  FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND image_url ILIKE '%images.unsplash.com%'
  GROUP BY 1
  HAVING COUNT(*) > 1
  ORDER BY n DESC, photo
`);

const diacritic = await c.query(`
  SELECT slug, image_url
  FROM recipes
  WHERE slug ~ '[^a-z0-9-]'
    AND status = 'published'
  ORDER BY slug
  LIMIT 40
`);

const hubs = await c.query(`
  SELECT country, COUNT(*)::int AS n
  FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND country IN ('Gabon','Republic of the Congo','Congo','Tanzania','Uganda','Cape Verde')
  GROUP BY country
  ORDER BY country
`);

await c.end();

const out = {
  census: census.rows[0],
  remaining_mismatch: remaining.rows,
  reuse_clusters: reuse.rows,
  diacritic_slugs: diacritic.rows,
  hubs: hubs.rows,
};
writeFileSync("output/unsplash-live-audit.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
