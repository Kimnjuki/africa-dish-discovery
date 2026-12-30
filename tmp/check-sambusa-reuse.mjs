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
const r = await c.query(`
  SELECT slug, image_url FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND (
      image_url ILIKE '%samosa%'
      OR image_url ILIKE '%sambusa%'
      OR image_url ILIKE '%akamu%'
      OR image_url ILIKE '%ogi%'
      OR image_url ILIKE '%banga%'
      OR image_url ILIKE '%oha%'
      OR slug IN ('sambos-madagascar','ogi-akamu-nigeria','oha-soup-nigeria','sambusa')
    )
  ORDER BY slug
`);
await c.end();
console.log(JSON.stringify(r.rows, null, 2));
