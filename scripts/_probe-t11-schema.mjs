import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [
        l.slice(0, i).trim(),
        l.slice(i + 1).trim().replace(/^["']|["']$/g, ""),
      ];
    })
);

const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const cols = await c.query(`
  SELECT column_name, data_type, udt_name
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipes'
    AND column_name IN (
      'ingredients','steps','image_url','is_african','summary','servings',
      'prep_time_minutes','cook_time_minutes','updated_at','created_at',
      'status','published_at','noindex','country_id','geo_scope',
      'content_rights_status','slug','name'
    )
  ORDER BY 1
`);

const types = await c.query(`
  SELECT typname FROM pg_type WHERE typname = 'recipe_status'
`);

const sample = await c.query(`
  SELECT
    pg_typeof(ingredients)::text AS ingredients_type,
    pg_typeof(steps)::text AS steps_type,
    jsonb_typeof(to_jsonb(ingredients)) AS ingredients_json_kind,
    jsonb_typeof(to_jsonb(steps)) AS steps_json_kind
  FROM recipes LIMIT 1
`);

const ri = await c.query(`
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_name='recipe_ingredients'
  ) AS has_recipe_ingredients
`);

console.log(JSON.stringify({ cols: cols.rows, types: types.rows, sample: sample.rows[0], ri: ri.rows[0] }, null, 2));
await c.end();
