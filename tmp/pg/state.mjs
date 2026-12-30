// Read-only: where did the previous session stop?
import pg from "pg"; import { existsSync, readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect(); await c.query("set default_transaction_read_only = on");
const q = async (n, s, p) => { try { console.log("##", n, JSON.stringify((await c.query(s, p)).rows, null, 1)); } catch (e) { console.log("##", n, "ERROR", e.message); } };
await q("functions", "select proname from pg_proc where pronamespace='public'::regnamespace and proname in ('sync_recipe_ingredients_from_json','resolve_ingredient_id','ingredient_match_key','resolve_recipe_ingredient_line','trg_recipes_sync_ingredients') order by 1");
await q("triggers", "select tgrelid::regclass::text t, tgname, tgenabled from pg_trigger where not tgisinternal and tgrelid in ('public.recipes'::regclass,'public.recipe_ingredients'::regclass) order by 1,2");
await q("ingredient_id nullable / name column", "select column_name, is_nullable from information_schema.columns where table_schema='public' and table_name='recipe_ingredients' and column_name in ('ingredient_id','ingredient_name')");
await q("rows", "select count(*)::int lines, count(ingredient_id)::int matched, (select sum(jsonb_array_length(ingredients))::int from recipes) json_lines, (select count(*)::int from recipes) recipes from recipe_ingredients");
await q("recipes out of step", "select count(*)::int n from recipes r where jsonb_array_length(ingredients) <> (select count(*) from recipe_ingredients x where x.recipe_id=r.id)");
await q("queue", "select status, count(*)::int from recipe_ingredient_parse_queue group by 1");
await q("other sessions", "select pid, state, now()-xact_start as xact_age, left(query,80) q from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and xact_start is not null");
await q("two recipes", "select slug, status, noindex, country, updated_at from recipes where slug in ('neri-senegal','oha-seed-sauce-nigeria')");
await q("latest recipe edits", "select slug, updated_at from recipes order by updated_at desc limit 5");
await q("recipe image columns", "select column_name from information_schema.columns where table_schema='public' and table_name='recipes' and (column_name ilike '%image%' or column_name ilike '%photo%' or column_name ilike '%hero%')");
await q("egypt recipes", "select status, noindex, count(*)::int from recipes where country ilike 'egypt%' group by 1,2");
await c.end();
const f = "tmp/egypt-img/candidates.json"; const d = JSON.parse(readFileSync(f, "utf8"));
const wanted = [...readFileSync("tmp/egypt-search.mjs", "utf8").matchAll(/^  "([^"]+)": \[/gm)].map((m) => m[1]).filter((s) => s !== "salep-skip");
console.log("candidates", Object.keys(d).length, "of", wanted.length, "| empty:", Object.entries(d).filter(([, v]) => !v.length).map(([k]) => k).join(", "), "| missing:", wanted.filter((s) => !d[s]).join(", "));
if (existsSync("tmp/egypt-img/all.json")) { const a = JSON.parse(readFileSync("tmp/egypt-img/all.json", "utf8")); const arr = Array.isArray(a) ? a : Object.values(a); console.log("all.json", arr.length, JSON.stringify(arr[0]).slice(0, 600)); }
