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

const cons = await c.query(`
  SELECT conname, pg_get_constraintdef(oid) AS def, convalidated
  FROM pg_constraint
  WHERE conrelid = 'public.recipes'::regclass
    AND conname LIKE '%minutes%'
`);

const bad = await c.query(`
  SELECT
    count(*) FILTER (WHERE prep_time_minutes IS NOT NULL AND (prep_time_minutes < 0 OR prep_time_minutes > 1440))::int AS bad_prep,
    count(*) FILTER (WHERE cook_time_minutes IS NOT NULL AND (cook_time_minutes < 0 OR cook_time_minutes > 2880))::int AS bad_cook,
    max(prep_time_minutes) AS max_prep_m,
    max(cook_time_minutes) AS max_cook_m,
    max(prep_time) AS max_prep_legacy,
    max(cook_time) AS max_cook_legacy
  FROM recipes
`);

const cols = await c.query(`
  SELECT column_name FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipes'
    AND column_name IN ('passive_time_minutes','total_time_minutes')
`);

console.log(JSON.stringify({ cons: cons.rows, bad: bad.rows[0], cols: cols.rows }, null, 2));
await c.end();
