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

const dupes = await c.query(`
  SELECT recipe_id, sort_order, count(*)::int AS n
  FROM recipe_ingredients
  WHERE sort_order IS NOT NULL
  GROUP BY 1, 2
  HAVING count(*) > 1
  LIMIT 20
`);

const profiles = await c.query(`
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_name='profiles'
  ) AS has_profiles
`);

console.log(JSON.stringify({ dupes: dupes.rows.length, sample: dupes.rows.slice(0, 5), profiles: profiles.rows[0] }, null, 2));
await c.end();
