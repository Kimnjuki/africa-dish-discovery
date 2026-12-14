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

const riCols = await c.query(`
  SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipe_ingredients'
  ORDER BY ordinal_position
`);

const ingCols = await c.query(`
  SELECT column_name, data_type
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='ingredients'
    AND column_name IN ('id','name','slug','review_status','allergens','wikidata_qid')
  ORDER BY 1
`);

const fns = await c.query(`
  SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname='public'
    AND p.proname IN ('resolve_ingredient','norm_text','f_unaccent')
`);

const counts = await c.query(`
  SELECT
    (SELECT count(*)::int FROM recipes) AS recipes,
    (SELECT count(*)::int FROM recipe_ingredients) AS recipe_ingredients,
    (SELECT count(*)::int FROM ingredients) AS ingredients,
    (SELECT count(*)::int FROM recipes r
      WHERE r.ingredients IS NOT NULL
        AND jsonb_typeof(r.ingredients)='array'
        AND jsonb_array_length(r.ingredients) >= 1) AS recipes_with_json_ings,
    (SELECT count(*)::int FROM recipes r
      WHERE NOT EXISTS (
        SELECT 1 FROM recipe_ingredients ri WHERE ri.recipe_id = r.id
      )
      AND r.ingredients IS NOT NULL
      AND jsonb_typeof(r.ingredients)='array'
      AND jsonb_array_length(r.ingredients) >= 1) AS recipes_json_only
`);

const sampleJson = await c.query(`
  SELECT slug, jsonb_typeof(ingredients) AS kind,
         ingredients->0 AS first
  FROM recipes
  WHERE ingredients IS NOT NULL AND jsonb_typeof(ingredients)='array'
  LIMIT 5
`);

const sampleRi = await c.query(`
  SELECT ri.* FROM recipe_ingredients ri LIMIT 3
`);

const tables = await c.query(`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema='public'
    AND table_name IN (
      'recipe_ingredient_parse_queue','ingredient_aliases'
    )
`);

console.log(
  JSON.stringify(
    {
      riCols: riCols.rows,
      ingCols: ingCols.rows,
      fns: fns.rows,
      counts: counts.rows[0],
      sampleJson: sampleJson.rows,
      sampleRi: sampleRi.rows,
      tables: tables.rows,
    },
    null,
    2
  )
);
await c.end();
