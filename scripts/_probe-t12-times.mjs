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
  SELECT column_name, data_type
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipes'
    AND column_name IN (
      'prep_time','cook_time','prep_time_minutes','cook_time_minutes',
      'passive_time_minutes','total_time_minutes'
    )
  ORDER BY 1
`);

const conflicts = await c.query(`
  SELECT
    count(*) FILTER (
      WHERE prep_time IS NOT NULL AND prep_time_minutes IS NOT NULL
        AND prep_time IS DISTINCT FROM prep_time_minutes
    )::int AS prep_conflicts,
    count(*) FILTER (
      WHERE cook_time IS NOT NULL AND cook_time_minutes IS NOT NULL
        AND cook_time IS DISTINCT FROM cook_time_minutes
    )::int AS cook_conflicts,
    count(*) FILTER (WHERE prep_time_minutes IS NULL AND prep_time IS NOT NULL)::int AS prep_needs_backfill,
    count(*) FILTER (WHERE cook_time_minutes IS NULL AND cook_time IS NOT NULL)::int AS cook_needs_backfill
  FROM recipes
`);

console.log(JSON.stringify({ cols: cols.rows, conflicts: conflicts.rows[0] }, null, 2));
await c.end();
