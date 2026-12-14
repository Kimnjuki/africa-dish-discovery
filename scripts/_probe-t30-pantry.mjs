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
  SELECT column_name, data_type, column_default, is_nullable
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='pantry_items'
  ORDER BY ordinal_position
`);

const stats = await c.query(`
  SELECT count(*)::int AS n,
         count(distinct user_id)::int AS users,
         count(*) FILTER (WHERE ingredient_id IS NOT NULL)::int AS linked,
         count(*) FILTER (WHERE array_length(string_to_array(btrim(ingredient_name), ' '),1) > 4)::int AS over_4_words,
         count(*) FILTER (WHERE ingredient_name ~ '[,;\\n]')::int AS with_comma,
         count(*) FILTER (WHERE ingredient_name ~ '\\.$')::int AS trailing_period
  FROM pantry_items
`);

const bad = await c.query(`
  SELECT id, ingredient_name, quantity, unit
  FROM pantry_items
  WHERE lower(btrim(ingredient_name)) IN (
      'a rich','black','tender marinated chicken','spiced tomato-butter cream sauce.'
    )
     OR ingredient_name ~ '\\.$'
     OR ingredient_name ~ '[,;\\n]'
     OR array_length(string_to_array(btrim(ingredient_name), ' '),1) > 4
  ORDER BY ingredient_name
  LIMIT 40
`);

const multi = await c.query(`
  SELECT id, ingredient_name
  FROM pantry_items
  WHERE ingredient_name ~ '\\s' AND array_length(string_to_array(btrim(ingredient_name), ' '),1) BETWEEN 2 AND 8
  ORDER BY length(ingredient_name) DESC
  LIMIT 20
`);

console.log(JSON.stringify({ cols: cols.rows, stats: stats.rows[0], bad: bad.rows, multi: multi.rows }, null, 2));
await c.end();
