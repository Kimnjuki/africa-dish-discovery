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

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const cols = await c.query(`
  SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipes'
  ORDER BY ordinal_position
`);

const sample = await c.query(`
  SELECT id, slug, status, noindex, is_african, continent, country, country_id,
         geo_scope, content_rights_status, category, item_type, difficulty,
         cuisine_type, dish_id, region_id
  FROM recipes
  WHERE slug = 'nyembwe-chicken-gabon'
`);

const names = [
  "fish","onion","tomato","garlic","lemon","chili","vegetable oil","salt",
  "peanut butter","chicken","tomato paste","okra","palm oil","beef","plantain",
  "water","salted fish","sorrel","pumpkin seeds","cassava flour","maize flour",
  "wheat flour","coconut milk","sugar","yeast","cardamom","green banana",
  "maize","beans","dried fish","spinach","potato","carrot","coriander",
  "banana","cowpea","termite","milk","mustard","groundnut","peanut"
];
const resolved = [];
for (const name of names) {
  const r = await c.query(`SELECT public.resolve_ingredient($1, $2) AS resolved`, [name, "GA"]);
  resolved.push({ name, resolved: r.rows[0]?.resolved ?? r.rows[0] });
}

const storage = await c.query(`
  SELECT id, name, public FROM storage.buckets WHERE name = 'recipe-uploads'
`);

console.log(JSON.stringify({
  required: cols.rows.filter((r) => r.is_nullable === "NO"),
  allCols: cols.rows.map((r) => r.column_name),
  sample: sample.rows[0],
  unresolved: resolved.filter((r) => !r.id),
  resolvedCount: resolved.filter((r) => r.id).length,
  storage: storage.rows,
}, null, 2));
await c.end();
