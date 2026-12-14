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

const unresolved = await c.query(`
  SELECT count(*) FILTER (WHERE country_id IS NULL AND geo_scope = 'country')::int AS unresolved_country,
         count(*) FILTER (WHERE geo_scope = 'multi_country')::int AS multi_country,
         count(*) FILTER (WHERE geo_scope = 'global')::int AS global_scope
  FROM recipes
`);

const review = await c.query(`
  SELECT entity, count(*)::int AS n FROM needs_country_review GROUP BY 1 ORDER BY 1
`);

const sample = await c.query(`
  SELECT entity, name, raw_country FROM needs_country_review LIMIT 15
`);

console.log(JSON.stringify({ unresolved: unresolved.rows[0], review: review.rows, sample: sample.rows }, null, 2));
await c.end();
