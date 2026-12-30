import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const c = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const view = await c.query(`SELECT pg_get_viewdef('public.recipe_publish_readiness'::regclass, true) AS def`);
const steps = await c.query(`
  SELECT column_name, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipe_steps'
  ORDER BY ordinal_position
`);
const stepsConstraints = await c.query(`
  SELECT conname, pg_get_constraintdef(oid) AS def
  FROM pg_constraint
  WHERE conrelid = 'public.recipe_steps'::regclass
`);
const trigger = await c.query(`
  SELECT tgname, tgenabled, pg_get_triggerdef(oid) AS def
  FROM pg_trigger
  WHERE tgrelid = 'public.recipes'::regclass AND NOT tgisinternal
`);
const luwombo = await c.query(`
  SELECT slug, image_url FROM recipes
  WHERE slug IN ('luwombo-uganda','luwombo-nsenene-uganda')
`);
const groundnut = await c.query(
  `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2) LIMIT 1`,
  ["groundnut", "UG"]
);
const cowpea = await c.query(
  `SELECT ingredient_id, score, via FROM public.resolve_ingredient($1, $2) LIMIT 1`,
  ["cowpea", "UG"]
);

const out = {
  view: view.rows[0]?.def,
  stepsCols: steps.rows,
  stepsConstraints: stepsConstraints.rows,
  recipeTriggers: trigger.rows,
  luwombo: luwombo.rows,
  groundnut: groundnut.rows[0] || null,
  cowpea: cowpea.rows[0] || null,
};
writeFileSync("output/apply-schema-live.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await c.end();
