import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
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
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
console.log("OK connected");

const noRls = await client.query(`
  select tablename from pg_tables
  where schemaname='public' and not rowsecurity order by 1`);
console.log("RLS off:", noRls.rows.map((r) => r.tablename).join(", ") || "(none)");

const enums = await client.query(`
  select typname, array_agg(enumlabel order by enumsortorder) as labels
  from pg_type t join pg_enum e on e.enumtypid=t.oid
  where typname in ('app_role','recipe_variant_type','content_rights_status')
  group by typname`);
console.log("enums", enums.rows);

const cols = await client.query(`
  select column_name from information_schema.columns
  where table_schema='public' and table_name='recipe_ingredients'
  order by 1`);
console.log("recipe_ingredients cols", cols.rows.map((r) => r.column_name).join(", "));

const counts = await client.query(`
  select
    (select count(*) from recipes) as recipes,
    (select count(*) from dishes) as dishes,
    (select count(*) from ingredients) as ingredients`);
console.log("counts", counts.rows[0]);

mkdirSync(resolve("backups"), { recursive: true });
writeFileSync(
  resolve("backups/t00-live-audit.json"),
  JSON.stringify(
    { at: new Date().toISOString(), noRls: noRls.rows, enums: enums.rows, counts: counts.rows[0] },
    null,
    2
  )
);
await client.end();
