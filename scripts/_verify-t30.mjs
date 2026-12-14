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

const status = await c.query(`SELECT status, count(*)::int AS n FROM pantry_items GROUP BY 1 ORDER BY 1`);
const bad = await c.query(`
  SELECT ingredient_name FROM pantry_items
  WHERE array_length(string_to_array(ingredient_name,' '),1) > 4
     OR ingredient_name ~ '[,;\\n]'
     OR ingredient_name ~ '\\.$'
`);
const sample = await c.query(`
  SELECT ingredient_name, status, ingredient_id IS NOT NULL AS linked, quantity, unit
  FROM pantry_items ORDER BY ingredient_name LIMIT 20
`);

console.log(JSON.stringify({ status: status.rows, bad: bad.rows, sample: sample.rows }, null, 2));
await c.end();
