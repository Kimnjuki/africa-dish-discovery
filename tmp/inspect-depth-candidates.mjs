import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const slugs = [
  "matooke-groundnut-sauce-uganda",
  "matoke-uganda",
  "cassava-groundnut-uganda",
  "groundnut-soup-uganda",
  "coconut-bean-soup-tanzania",
  "maharage-ya-nazi-tanzania",
  "mchuzi-wa-samaki-tanzania",
  "fish-curry-east-africa",
  "odika-sauce-gabon",
  "odika-chicken-gabon",
  "nyembwe-chicken-gabon",
  "ugali-kenya",
  "mandazi-kenya",
  "mukene",
];

async function one(slug) {
  const res = await fetch(
    `${url}/rest/v1/recipes?slug=eq.${encodeURIComponent(slug)}&select=id,slug,name,country,country_id,status,noindex,is_african,continent,summary,history,ingredients,steps,prep_time_minutes,cook_time_minutes,servings,image_url,content_rights_status,category,tags,dish_id,geo_scope`,
    { headers }
  );
  const data = await res.json();
  return data[0] || null;
}

const rows = [];
for (const slug of slugs) rows.push(await one(slug));

const countries = await fetch(
  `${url}/rest/v1/countries?select=id,name,slug,iso2&name=in.(Gabon,Republic%20of%20the%20Congo,Tanzania,Uganda,Kenya)`,
  { headers }
).then((r) => r.json());

const sample = await fetch(
  `${url}/rest/v1/recipes?slug=eq.matoke-uganda&select=*`,
  { headers }
).then((r) => r.json());

const ri = await fetch(
  `${url}/rest/v1/recipe_ingredients?recipe_id=eq.${sample[0]?.id}&select=*&limit=5`,
  { headers }
).then((r) => r.json());

writeFileSync(
  "output/depth-candidate-inspect.json",
  JSON.stringify(
    {
      countries,
      recipeKeys: sample[0] ? Object.keys(sample[0]).sort() : [],
      sampleIngredients: sample[0]?.ingredients,
      sampleSteps: sample[0]?.steps,
      recipeIngredientsSample: ri,
      rows: rows.map((r) =>
        r
          ? {
              slug: r.slug,
              name: r.name,
              country: r.country,
              country_id: r.country_id,
              status: r.status,
              noindex: r.noindex,
              summary: r.summary,
              history: String(r.history || "").slice(0, 280),
              ingredients: r.ingredients,
              steps: r.steps,
              times: [r.prep_time_minutes, r.cook_time_minutes, r.servings],
              image_url: r.image_url,
              rights: r.content_rights_status,
              dish_id: r.dish_id,
              geo_scope: r.geo_scope,
            }
          : null
      ),
    },
    null,
    2
  )
);
console.log(JSON.stringify({ countries, recipeKeys: sample[0] ? Object.keys(sample[0]).sort() : [], found: rows.filter(Boolean).map((r) => r.slug), missing: slugs.filter((s, i) => !rows[i]) }, null, 2));
