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

const q = async (label, sql) => {
  const r = await c.query(sql);
  return { label, rows: r.rows };
};

const out = {
  meal_plans: await q(
    "meal_plans",
    `select count(*)::int as orphans from meal_plans m
     where m.user_id is not null and not exists (select 1 from profiles p where p.id = m.user_id)`
  ),
  saved_items: await q(
    "saved_items",
    `select count(*)::int as orphans from saved_items s
     where s.user_id is not null and not exists (select 1 from profiles p where p.id = s.user_id)`
  ),
  reviews: await q(
    "reviews",
    `select count(*)::int as orphans from recipe_reviews r
     where r.user_id is not null and not exists (select 1 from profiles p where p.id = r.user_id)`
  ),
  profiles_cols: await q(
    "profiles_cols",
    `select column_name from information_schema.columns
     where table_schema='public' and table_name='profiles'
     order by ordinal_position limit 20`
  ),
};
console.log(JSON.stringify(out, null, 2));
await c.end();
