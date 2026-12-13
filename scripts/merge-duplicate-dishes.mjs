/**
 * T23: Merge duplicate dishes (same lower(name), country_id). Keeps oldest id.
 * Usage: node scripts/merge-duplicate-dishes.mjs [--dry-run]
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";

const dryRun = process.argv.includes("--dry-run");
const env = Object.fromEntries(
  readFileSync(resolve(".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = env.DIRECT_URL || env.DATABASE_URL;
if (!url) {
  console.error("Missing DIRECT_URL");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

const { rows: groups } = await client.query(`
  select lower(name) as name_key, country_id, array_agg(id order by created_at) as dish_ids
  from public.dishes
  group by lower(name), country_id
  having count(*) > 1
`);

console.log(`duplicate groups: ${groups.length}`);
let merged = 0;

for (const g of groups) {
  const [keep, ...drop] = g.dish_ids;
  if (!drop.length) continue;
  console.log(`keep ${keep}, merge ${drop.join(",")} (${g.name_key})`);
  if (dryRun) {
    merged += drop.length;
    continue;
  }
  await client.query("begin");
  try {
    await client.query(
      `update public.recipes set dish_id = $1 where dish_id = any($2::uuid[])`,
      [keep, drop]
    );
    await client.query(`delete from public.dishes where id = any($1::uuid[])`, [drop]);
    await client.query("commit");
    merged += drop.length;
  } catch (e) {
    await client.query("rollback");
    console.error("merge failed", g, e.message);
  }
}

console.log(dryRun ? `dry-run would remove ${merged} dishes` : `removed ${merged} duplicate dishes`);
await client.end();