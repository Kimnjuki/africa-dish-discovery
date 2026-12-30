import { readFileSync } from "node:fs";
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
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const slugs = [
  "umfino-south-africa","tomato-bredie-south-africa","ujeqe-south-africa",
  "koko-porridge-nigeria-nigeria","ogi-nigeria","moroho-oa-lesotho-lesotho",
  "bohobe-ba-poone-lesotho","waterblommetjiebredie-south-africa","denningvleis-south-africa",
];
const recipes = await c.query(
  `SELECT slug, name, image_url FROM recipes WHERE slug = ANY($1::text[]) ORDER BY slug`,
  [slugs]
);
const hits = await c.query(`
  SELECT slug, image_url FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND (
      image_url ILIKE '%Pap and spinach%'
      OR image_url ILIKE '%Pap_and_spinach%'
      OR image_url ILIKE '%pap and spinach%'
      OR image_url ILIKE '%Tamatie Bredie%'
      OR image_url ILIKE '%Tamatie_Bredie%'
      OR image_url ILIKE '%Pap (ogi)%'
      OR image_url ILIKE '%Wiki Loves Africa14%'
      OR image_url ILIKE '%pap and spinach with beans%'
    )
`);
await c.end();
console.log(JSON.stringify({ recipes: recipes.rows, hits: hits.rows }, null, 2));
