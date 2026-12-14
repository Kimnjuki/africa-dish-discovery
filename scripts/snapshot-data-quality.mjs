/**
 * T39: Persist today's data_quality_scorecard rows into data_quality_snapshots.
 */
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
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const { rows } = await client.query(
  `select metric, numerator, denominator from public.data_quality_scorecard`
);

await client.query("begin");
for (const r of rows) {
  await client.query(
    `insert into public.data_quality_snapshots (taken_on, metric, numerator, denominator)
     values (current_date, $1, $2, $3)
     on conflict (taken_on, metric) do update
       set numerator = excluded.numerator, denominator = excluded.denominator`,
    [r.metric, r.numerator, r.denominator]
  );
}
await client.query("commit");
console.log(`snapshotted ${rows.length} metrics for`, new Date().toISOString().slice(0, 10));
await client.end();