import pg from "pg"; import { readFileSync, existsSync } from "node:fs";
if (!existsSync("output/t01-distilling-before-2026-12-30.json")) throw new Error("no backup");
const env = Object.fromEntries(readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const { SAFE, P } = JSON.parse(readFileSync("tmp/t01-plan.json", "utf8"));
const c = new pg.Client({ connectionString: env.DIRECT_URL || env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
try {
  await c.query("begin");
  for (const slug of ["waragi-uganda", "lotoko-drc"]) {
    const p = P[slug];
    const { rows } = await c.query(`update recipes set summary=$2, brief_description=$2, history=$3, history_sources=$4::jsonb, safety_notes=$5,
      ingredients='[]'::jsonb, steps='[]'::jsonb, noindex=true, item_type='cultural_note', category='Drink',
      prep_time_minutes=null, cook_time_minutes=null, passive_time_minutes=null, servings=null, difficulty=null,
      calories=null, protein=null, carbs=null, fats=null, dietary_tags='{}',
      verification_status=case when slug='lotoko-drc' then null else verification_status end
      where slug=$1 returning id`, [slug, p.summary, p.history, JSON.stringify(p.src), SAFE]);
    if (rows.length !== 1) throw new Error(slug);
    const id = rows[0].id;
    const d = await c.query("delete from recipe_steps where recipe_id=$1", [id]);
    const q = await c.query("delete from recipe_ingredient_parse_queue where recipe_id=$1", [id]);
    const left = await c.query("select count(*) from recipe_ingredients where recipe_id=$1", [id]);
    console.log(slug, "steps deleted", d.rowCount, "queue deleted", q.rowCount, "ingredients left", left.rows[0].count);
    if (left.rows[0].count !== "0") throw new Error("ingredients remain");
  }
  await c.query("commit");
} catch (e) { await c.query("rollback"); throw e; } finally { await c.end(); }
