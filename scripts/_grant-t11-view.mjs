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
await c.query(
  "grant select on public.recipe_publish_readiness to anon, authenticated, service_role"
);
const r = await c.query(`
  select
    count(*) filter (where status = 'draft' and coalesce(array_length(blockers,1),0) = 0)::int as ready_drafts,
    count(*) filter (where status = 'draft')::int as drafts,
    count(*) filter (where status = 'published' and not noindex)::int as public_ok
  from recipe_publish_readiness
`);
console.log(JSON.stringify(r.rows[0], null, 2));
await c.end();
