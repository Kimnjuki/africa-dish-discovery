/**
 * Apply pending World-Class migrations (20261213090000+) in filename order.
 * Requires working DIRECT_URL in .env
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import pg from "pg";

const root = resolve("supabase/migrations");
const pending = readdirSync(root)
  .filter((f) => f.startsWith("20261213") && f.endsWith(".sql"))
  .filter((f) => {
    const n = parseInt(f.slice(0, 14), 10);
    return n >= 20261213090000;
  })
  .sort();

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
console.log("connected", url.replace(/:[^:@]+@/, ":****@"));

for (const file of pending) {
  const sql = readFileSync(join(root, file), "utf8");
  console.log("applying", file);
  try {
    await client.query("begin");
    await client.query(sql);
    await client.query("commit");
    console.log("  ok");
  } catch (e) {
    await client.query("rollback");
    console.error("  FAIL", e.message);
    process.exit(1);
  }
}

await client.end();
console.log(`applied ${pending.length} migrations`);