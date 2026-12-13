/**
 * T22: Report external recipe image hosts (dry-run CSV to stdout).
 * Usage: node scripts/migrate-images.mjs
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
const url = env.DIRECT_URL || env.DATABASE_URL;
if (!url) {
  console.error("Missing DIRECT_URL");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

const { rows } = await client.query(`
  select host, recipes, array_to_string(sample_slugs, '|') as samples
  from public.external_image_audit
  order by recipes desc
`);

console.log("host,recipes,sample_slugs");
for (const r of rows) {
  console.log(`${JSON.stringify(r.host)},${r.recipes},${JSON.stringify(r.samples)}`);
}

await client.end();