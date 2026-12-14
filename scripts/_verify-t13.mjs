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

const ri = await c.query(`
  SELECT
    count(*)::int AS total,
    count(*) FILTER (WHERE resolution_status <> 'resolved')::int AS unresolved,
    count(*) FILTER (WHERE quantity_numeric IS NOT NULL)::int AS with_qty,
    count(*) FILTER (WHERE source = 't13-parser')::int AS from_parser
  FROM recipe_ingredients
`);

const thin = await c.query(`
  SELECT count(*)::int AS published_under_3
  FROM recipes r
  WHERE r.status = 'published'
    AND (SELECT count(*) FROM recipe_ingredients ri WHERE ri.recipe_id = r.id) < 3
`);

const queue = await c.query(`
  SELECT status, count(*)::int AS n
  FROM recipe_ingredient_parse_queue
  GROUP BY 1
  ORDER BY 1
`);

const coverage = await c.query(`
  WITH lines AS (
    SELECT r.id,
           jsonb_array_length(r.ingredients) AS json_n,
           (SELECT count(*) FROM recipe_ingredients ri WHERE ri.recipe_id = r.id) AS ri_n
    FROM recipes r
    WHERE r.status = 'published'
      AND r.ingredients IS NOT NULL
      AND jsonb_typeof(r.ingredients) = 'array'
  )
  SELECT
    count(*)::int AS published,
    count(*) FILTER (WHERE ri_n >= 3)::int AS with_3_plus,
    round(100.0 * sum(LEAST(ri_n, json_n)) / nullif(sum(json_n), 0), 2) AS approx_line_coverage_pct
  FROM lines
`);

const proposed = await c.query(`
  SELECT count(*)::int AS n FROM ingredients WHERE review_status = 'proposed' AND source = 't13-parser'
`);

console.log(
  JSON.stringify(
    {
      recipe_ingredients: ri.rows[0],
      published_under_3: thin.rows[0].published_under_3,
      queue: queue.rows,
      coverage: coverage.rows[0],
      proposed_ingredients: proposed.rows[0].n,
    },
    null,
    2
  )
);
await c.end();
