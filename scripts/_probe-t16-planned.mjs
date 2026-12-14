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
  SELECT column_name FROM information_schema.columns
  WHERE table_schema='public' AND table_name='planned_meals'
  ORDER BY ordinal_position
`);

const dupes = await c.query(`
  SELECT meal_plan_id, day_of_week, meal_type, recipe_id, count(*)::int AS n
  FROM planned_meals
  GROUP BY 1,2,3,4
  HAVING count(*) > 1
  LIMIT 20
`);

console.log(JSON.stringify({ cols: cols.rows, dupes: dupes.rows, dupe_groups: dupes.rowCount }, null, 2));
await c.end();
