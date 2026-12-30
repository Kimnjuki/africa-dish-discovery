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
const like = await c.query(`
  SELECT id, name, canonical_name FROM ingredients
  WHERE name ILIKE '%nsenene%' OR name ILIKE '%grasshopper%' OR name ILIKE '%termite%'
     OR name ILIKE '%insect%' OR name ILIKE '%hibiscus%' OR name ILIKE '%sorrel%'
     OR name ILIKE '%ngai%' OR name ILIKE '%spinach%' OR name ILIKE '%leaf%'
     OR canonical_name ILIKE '%nsenene%' OR canonical_name ILIKE '%grasshopper%'
  ORDER BY name
  LIMIT 80
`);
const aliases = await c.query(`
  SELECT alias, alias_normalized, country_code, ingredient_id, review_status
  FROM ingredient_aliases
  WHERE alias_normalized ILIKE '%nsenene%' OR alias_normalized ILIKE '%termite%'
     OR alias_normalized ILIKE '%sorrel%' OR alias_normalized ILIKE '%ngai%'
     OR alias_normalized ILIKE '%hibiscus%' OR alias_normalized ILIKE '%oseille%'
     OR alias_normalized ILIKE '%grasshopper%'
  ORDER BY alias_normalized
  LIMIT 80
`);
const names = ["hibiscus", "hibiscus leaves", "spinach", "cassava leaves", "grasshopper", "grasshoppers", "insect", "edible insects", "leafy greens"];
const resolved = [];
for (const name of names) {
  const r = await c.query(`SELECT ingredient_id, score, via FROM public.resolve_ingredient($1,$2) LIMIT 1`, [name, "UG"]);
  resolved.push({ name, ...r.rows[0] });
}
console.log(JSON.stringify({ like: like.rows, aliases: aliases.rows, resolved }, null, 2));
await c.end();
