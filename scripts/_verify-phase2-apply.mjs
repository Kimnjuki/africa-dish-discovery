import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const client = new pg.Client({
  connectionString: env.DIRECT_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const checks = [
  ["recipe_steps", "select count(*)::int as n from public.recipe_steps"],
  ["collections", "select count(*)::int as n from public.collections"],
  ["scorecard", "select count(*)::int as n from public.data_quality_scorecard"],
  [
    "search_recipes",
    "select count(*)::int as n from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='search_recipes'",
  ],
];

for (const [label, sql] of checks) {
  const { rows } = await client.query(sql);
  console.log(label, rows[0]);
}

await client.end();