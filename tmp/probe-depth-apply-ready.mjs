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

const pack = JSON.parse(readFileSync("data/thin-hub-depth-pack.json", "utf8"));
const slugs = pack.recipes.map((r) => r.slug);

const recipeCols = await c.query(`
  SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipes'
  ORDER BY ordinal_position
`);
const riCols = await c.query(`
  SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='recipe_ingredients'
  ORDER BY ordinal_position
`);

const existing = await c.query(
  `SELECT slug, status, noindex, country FROM recipes WHERE slug = ANY($1::text[])`,
  [slugs]
);

const hubs = await c.query(`
  SELECT country, slug, name, image_url
  FROM recipes
  WHERE country IN ('Gabon','Republic of the Congo','Tanzania','Uganda')
    AND status='published' AND coalesce(noindex,false)=false
  ORDER BY country, slug
`);

const countries = await c.query(`
  SELECT id, name FROM countries
  WHERE name IN ('Gabon','Republic of the Congo','Tanzania','Uganda')
`);

const sample = await c.query(`
  SELECT id, slug, status, noindex, is_african, continent, country, country_id,
         geo_scope, content_rights_status, category, item_type, difficulty,
         cuisine_type, dish_id, region_id, ingredients, steps, image_url, summary
  FROM recipes WHERE slug='nyembwe-chicken-gabon'
`);

const zero = await c.query(`
  SELECT r.slug, r.name, r.country, r.status, r.noindex, r.is_african,
         r.content_rights_status, r.image_url, pr.blockers
  FROM recipes r
  JOIN recipe_publish_readiness pr ON pr.slug = r.slug
  WHERE (r.status IS DISTINCT FROM 'published' OR coalesce(r.noindex,false)=true)
    AND coalesce(array_length(pr.blockers,1),0)=0
    AND coalesce(r.is_african,false)=true
  ORDER BY r.country, r.slug
`);

const uniqueNames = [...new Set(pack.recipes.flatMap((r) => r.ingredients.map((i) => i.name)))];
const countryCode = {
  Gabon: "GA",
  "Republic of the Congo": "CG",
  Tanzania: "TZ",
  Uganda: "UG",
};
const unresolved = [];
for (const rec of pack.recipes) {
  for (const ing of rec.ingredients) {
    const resolved = await c.query(
      `SELECT public.resolve_ingredient($1,$2)::text AS resolved`,
      [ing.name, countryCode[rec.country]]
    );
    const text = resolved.rows[0]?.resolved || "";
    const m = text.match(/^\(([^,]+),/);
    if (!m || m[1] === "" || m[1] === "null") {
      unresolved.push({ slug: rec.slug, name: ing.name, resolved: text });
    }
  }
}

const out = {
  recipeRequired: recipeCols.rows.filter((r) => r.is_nullable === "NO"),
  recipeCols: recipeCols.rows.map((r) => r.column_name),
  riRequired: riCols.rows.filter((r) => r.is_nullable === "NO"),
  riCols: riCols.rows.map((r) => r.column_name),
  existing,
  hubCounts: hubs.rows.reduce((a, r) => {
    a[r.country] = (a[r.country] || 0) + 1;
    return a;
  }, {}),
  hubNames: hubs.rows.map((r) => `${r.country}|${r.slug}|${r.name}|${r.image_url}`),
  countries: countries.rows,
  sample: sample.rows[0],
  zeroCleanUnpublished: zero.rows.length,
  zeroSlugs: zero.rows.map((r) => `${r.country}|${r.slug}|${r.name}|${(r.blockers || []).join(",")}`),
  unresolved,
  uniqueIngredientNames: uniqueNames,
};
writeFileSync("output/depth-apply-ready.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  existing: existing.rows,
  hubCounts: out.hubCounts,
  countries: countries.rows,
  sampleKeys: Object.keys(sample.rows[0] || {}),
  sampleStatus: sample.rows[0] && {
    status: sample.rows[0].status,
    country_id: sample.rows[0].country_id,
    content_rights_status: sample.rows[0].content_rights_status,
    geo_scope: sample.rows[0].geo_scope,
    dish_id: sample.rows[0].dish_id,
    cuisine_type: sample.rows[0].cuisine_type,
    ingredientsType: Array.isArray(sample.rows[0].ingredients) ? "array" : typeof sample.rows[0].ingredients,
    ingredientsSample: sample.rows[0].ingredients,
    stepsSample: sample.rows[0].steps,
  },
  recipeRequired: out.recipeRequired,
  riRequired: out.riRequired,
  riCols: out.riCols,
  zeroCleanUnpublished: out.zeroCleanUnpublished,
  unresolved,
}, null, 2));
await c.end();
