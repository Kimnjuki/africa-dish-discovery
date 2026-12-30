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
const needles = [
  "koba", "sorghum", "oha", "banga", "samosa", "sambusa", "akamu", "koko",
  "coconut rice", "coconut_rice", "lamb stew", "palm nut", "ting", "bogobe",
];
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const r = await c.query(`
  SELECT slug, image_url FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND (
      image_url ILIKE ANY($1::text[])
      OR slug ILIKE ANY($2::text[])
    )
  ORDER BY slug
`, [
  needles.map((n) => `%${n}%`),
  ["%koba%", "%sorghum%", "%oha%", "%banga%", "%sambo%", "%sambusa%", "%akamu%", "%ogi%", "%koko%", "%ngoana%", "%mtsolola%", "%porridge%"],
]);
const used = await c.query(`
  SELECT slug, image_url FROM recipes
  WHERE status = 'published' AND COALESCE(noindex, false) = false
    AND image_url ILIKE '%supabase.co/storage%'
    AND (
      image_url ILIKE '%koba%'
      OR image_url ILIKE '%sorghum%'
      OR image_url ILIKE '%samosa%'
      OR image_url ILIKE '%oha%'
    )
`);
await c.end();
console.log(JSON.stringify({ matches: r.rows, used }, null, 2));
