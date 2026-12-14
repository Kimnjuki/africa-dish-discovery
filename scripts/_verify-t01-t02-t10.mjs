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

const url = env.DIRECT_URL || env.DATABASE_URL;
if (!url) {
  console.error("Missing DIRECT_URL / DATABASE_URL");
  process.exit(1);
}

const c = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

async function q(label, sql) {
  try {
    const r = await c.query(sql);
    return { label, ok: true, rows: r.rows };
  } catch (e) {
    return { label, ok: false, error: e.message };
  }
}

const results = {};

results.tables = await q(
  "tables",
  `SELECT table_name FROM information_schema.tables
   WHERE table_schema='public'
     AND table_name IN ('countries','country_aliases','content_rights')
   ORDER BY 1`
);

results.african = await q(
  "african",
  `SELECT count(*)::int AS n FROM countries WHERE is_african = true`
);

results.aliases = await q(
  "aliases",
  `SELECT count(*)::int AS n FROM country_aliases`
);

results.recipe_cols = await q(
  "recipe_cols",
  `SELECT column_name, data_type FROM information_schema.columns
   WHERE table_schema='public' AND table_name='recipes'
     AND (
       column_name ILIKE '%country%'
       OR column_name ILIKE '%geo%'
       OR column_name ILIKE '%rights%'
       OR column_name ILIKE '%diet%'
       OR column_name ILIKE '%allergen%'
       OR column_name ILIKE '%claim%'
     )
   ORDER BY 1`
);

results.content_rights = await q(
  "content_rights",
  `SELECT content_rights_status, count(*)::int AS n FROM recipes GROUP BY 1 ORDER BY 1`
);

results.country_id_counts = await q(
  "country_id_counts",
  `SELECT
     count(*) FILTER (WHERE country_id IS NOT NULL)::int AS with_country_id,
     count(*)::int AS total
   FROM recipes`
);

results.countries_sample = await q(
  "countries_sample",
  `SELECT iso2, name, is_african FROM countries ORDER BY iso2 LIMIT 10`
);

console.log(JSON.stringify(results, null, 2));
await c.end();
