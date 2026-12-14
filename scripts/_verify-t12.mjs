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

const nulls = await c.query(`
  SELECT count(*) FILTER (WHERE prep_time_minutes IS NULL)::int AS prep_null,
         count(*) FILTER (WHERE cook_time_minutes IS NULL)::int AS cook_null,
         count(*)::int AS total
  FROM recipes
`);
const conflicts = await c.query(`SELECT count(*)::int AS n FROM recipe_time_conflicts`);
const status = await c.query(`SELECT status::text, count(*)::int AS n FROM recipes GROUP BY 1 ORDER BY 1`);
const sample = await c.query(`
  SELECT slug, prep_time, prep_time_minutes, cook_time, cook_time_minutes, status::text
  FROM recipe_time_conflicts LIMIT 8
`);

console.log(JSON.stringify({ nulls: nulls.rows[0], conflicts: conflicts.rows[0].n, status: status.rows, sample: sample.rows }, null, 2));
await c.end();
