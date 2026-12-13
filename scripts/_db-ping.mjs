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
  console.error("missing DIRECT_URL/DATABASE_URL");
  process.exit(1);
}
console.log("url", url.replace(/:[^:@]+@/, ":****@"));

const c = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});
try {
  await c.connect();
  const r = await c.query("select current_user, now() as ts");
  console.log("ok", r.rows[0]);
  await c.end();
} catch (e) {
  console.error("fail", e.message);
  process.exit(1);
}
