/**
 * Apply a SQL file via DIRECT_URL (session pooler).
 * Usage: node scripts/_apply-sql-file.mjs path/to/file.sql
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
  console.error("Missing DIRECT_URL / DATABASE_URL");
  process.exit(1);
}

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/_apply-sql-file.mjs <file.sql>");
  process.exit(1);
}

const sql = readFileSync(resolve(file), "utf8");
const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});

await client.connect();
console.log("connected", url.replace(/:[^:@]+@/, ":****@"));
try {
  await client.query("begin");
  await client.query(sql);
  await client.query("commit");
  console.log("OK applied", file);
} catch (e) {
  await client.query("rollback");
  console.error("FAILED", e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
