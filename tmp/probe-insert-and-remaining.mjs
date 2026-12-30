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

const sample = await c.query(`
  SELECT slug, ingredients, steps, image_url, content_rights_status, status, noindex,
         cuisine_type, difficulty, category, item_type, geo_scope, is_african, continent
  FROM recipes WHERE slug = 'nyembwe-chicken-gabon'
`);
const ri = await c.query(`
  SELECT ingredient_id, quantity, unit, display_text, raw_text, sort_order, source
  FROM recipe_ingredients
  WHERE recipe_id = (SELECT id FROM recipes WHERE slug='nyembwe-chicken-gabon')
  ORDER BY sort_order
`);
const luwombo = await c.query(`
  SELECT slug, name, image_url FROM recipes
  WHERE slug IN ('luwombo-uganda','luwombo-royal-buganda')
`);
const remaining = await c.query(`
  SELECT r.slug, r.name, r.country, r.status, r.noindex, r.content_rights_status, pr.blockers
  FROM recipes r
  JOIN recipe_publish_readiness pr ON pr.slug = r.slug
  WHERE (r.status IS DISTINCT FROM 'published' OR coalesce(r.noindex,false)=true)
    AND coalesce(array_length(pr.blockers,1),0)=0
    AND coalesce(r.is_african,false)=true
  ORDER BY r.country, r.slug
`);
const constraints = await c.query(`
  SELECT conname, pg_get_constraintdef(oid) AS def
  FROM pg_constraint
  WHERE conrelid = 'public.recipes'::regclass
  ORDER BY conname
`);
const riConstraints = await c.query(`
  SELECT conname, pg_get_constraintdef(oid) AS def
  FROM pg_constraint
  WHERE conrelid = 'public.recipe_ingredients'::regclass
  ORDER BY conname
`);

const out = {
  sample: sample.rows[0],
  ri: ri.rows,
  luwombo: luwombo.rows,
  remainingCount: remaining.rows.length,
  remaining: remaining.rows.map((r) => `${r.country}|${r.slug}|${r.name}|${r.status}`),
  recipeConstraints: constraints.rows,
  riConstraints: riConstraints.rows,
};
writeFileSync("output/insert-and-remaining-probe.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  sampleIngredientsType: Array.isArray(out.sample.ingredients) ? "array" : typeof out.sample.ingredients,
  sampleIngredients: out.sample.ingredients,
  sampleSteps: out.sample.steps,
  sampleMeta: {
    rights: out.sample.content_rights_status,
    cuisine: out.sample.cuisine_type,
    difficulty: out.sample.difficulty,
    category: out.sample.category,
    item_type: out.sample.item_type,
  },
  riCount: out.ri.length,
  riSample: out.ri.slice(0, 3),
  luwombo: out.luwombo,
  remainingCount: out.remainingCount,
  remaining: out.remaining,
  recipeConstraints: out.recipeConstraints,
  riConstraints: out.riConstraints,
}, null, 2));
await c.end();
