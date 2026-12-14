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

const orphans = await c.query(`
  SELECT m.id, m.user_id,
    EXISTS (SELECT 1 FROM auth.users u WHERE u.id = m.user_id) AS in_auth,
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = m.user_id) AS in_profiles
  FROM meal_plans m
  WHERE m.user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = m.user_id)
`);

const fks = await c.query(`
  SELECT conname, pg_get_constraintdef(oid) AS def
  FROM pg_constraint
  WHERE conrelid = 'public.profiles'::regclass
`);

console.log(JSON.stringify({ orphans: orphans.rows, profile_fks: fks.rows }, null, 2));
await c.end();
