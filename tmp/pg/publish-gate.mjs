import pg from "pg"; import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect(); await c.query("set default_transaction_read_only = on");
for (const r of (await c.query("select n.nspname, p.proname, pg_get_functiondef(p.oid) d from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.prokind='f' and (p.prosrc ilike '%missing_image%' or p.prosrc ilike '%cannot be published%')")).rows) console.log("##", r.nspname, r.proname, "\n" + r.d);
for (const r of (await c.query("select tgname, pg_get_triggerdef(oid) d from pg_trigger where tgrelid='public.recipes'::regclass and not tgisinternal")).rows) console.log(r.d);
await c.end();
