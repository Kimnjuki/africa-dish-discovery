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
  WHERE table_schema='public' AND table_name='recipe_ingredients'
  ORDER BY ordinal_position
`);

const names = [
  "sorrel", "hibiscus", "hibiscus leaves", "ngai-ngai", "oseille", "roselle",
  "termite", "termites", "flying termites", "insect", "insects", "nswa", "ngumbi",
  "hibiscus leaf", "sour leaf", "bissap",
];
const resolved = [];
for (const name of names) {
  const r = await c.query(`SELECT public.resolve_ingredient($1, $2)::text AS resolved`, [name, "CG"]);
  resolved.push({ name, resolved: r.rows[0]?.resolved });
}

const like = await c.query(`
  SELECT id, name FROM ingredients
  WHERE name ILIKE '%sorrel%' OR name ILIKE '%hibiscus%' OR name ILIKE '%termite%'
     OR name ILIKE '%insect%' OR name ILIKE '%ngai%' OR name ILIKE '%oseille%'
     OR name ILIKE '%roselle%'
  ORDER BY name
  LIMIT 40
`);

const sampleIng = await c.query(`
  SELECT ingredients FROM recipes WHERE slug = 'nyembwe-chicken-gabon'
`);

const dishCols = await c.query(`
  SELECT column_name, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='dishes'
  ORDER BY ordinal_position
`);

console.log(JSON.stringify({
  riRequired: cols.rows.filter((r) => r.is_nullable === "NO"),
  riCols: cols.rows.map((r) => r.column_name),
  resolved,
  like: like.rows,
  sampleIngredients: sampleIng.rows[0]?.ingredients,
  dishRequired: dishCols.rows.filter((r) => r.is_nullable === "NO"),
}, null, 2));
await c.end();
