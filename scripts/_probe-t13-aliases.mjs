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

const aliasCols = await c.query(`
  SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='ingredient_aliases'
  ORDER BY ordinal_position
`);

const ingExtra = await c.query(`
  SELECT column_name FROM information_schema.columns
  WHERE table_schema='public' AND table_name='ingredients'
  ORDER BY ordinal_position
`);

const aliasStats = await c.query(`
  SELECT
    count(*)::int AS total,
    count(*) FILTER (WHERE review_status='approved')::int AS approved,
    count(*) FILTER (WHERE alias_normalized IS NOT NULL)::int AS with_norm
  FROM ingredient_aliases
`);

console.log(JSON.stringify({ aliasCols: aliasCols.rows, ingCols: ingExtra.rows, aliasStats: aliasStats.rows[0] }, null, 2));
await c.end();
