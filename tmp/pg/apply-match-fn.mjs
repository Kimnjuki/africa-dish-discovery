// Test the new function inside a transaction as an anonymous visitor; --apply keeps it.
import pg from "pg"; import { readFileSync } from "node:fs";
const APPLY = process.argv.includes("--apply");
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } }); await c.connect();
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n, x); };
await c.query("begin");
await c.query(readFileSync("supabase/migrations/20261229200000_match_recipes_for_ingredients.sql", "utf8"));
const ids = (await c.query("select id from ingredients where slug = any($1)", [["onion", "tomato", "rice", "garlic", "lentils", "chickpeas"]])).rows.map((r) => r.id);
await c.query("savepoint s"); await c.query("set local role anon");
const t = Date.now(); const rows = (await c.query("select * from match_recipes_for_ingredients($1, 0.35, 8)", [ids])).rows; const ms = Date.now() - t;
await c.query("rollback to s");
ok("anonymous visitor gets results", rows.length > 0, `${rows.length} in ${ms} ms, ${ids.length} pantry items`);
ok("fast enough", ms < 1500, ms);
for (const r of rows) {
  const lines = (await c.query("select ri.display_text d, i.name n, ri.is_optional o, r.slug, r.status, r.noindex from recipe_ingredients ri join recipes r on r.id=ri.recipe_id left join ingredients i on i.id=ri.ingredient_id where recipe_id=$1 order by sort_order", [r.recipe_id])).rows;
  console.log("  ", lines[0].slug, r.coverage, "missing", r.missing_count, "|", lines.map((l) => l.n || `?${l.d}`).join(", "));
  if (lines[0].status !== "published" || lines[0].noindex) ok("only public recipes", false, lines[0].slug);
}
ok("no pantry gives nothing", (await c.query("select * from match_recipes_for_ingredients('{}'::uuid[])")).rows.length === 0);
if (APPLY && !bad) { await c.query("commit"); console.log("COMMITTED"); } else { await c.query("rollback"); console.log(bad ? `${bad} FAILED` : "ALL OK (nothing saved)"); }
await c.end();
