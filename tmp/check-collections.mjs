import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);

const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

const slugs = [
  "dishes-with-no-chilli",
  "one-pot-dinners-under-30-minutes",
  "recipes-from-the-sahel",
  "street-food-you-can-make-at-home",
  "cook-with-millet-fonio-sorghum",
];

const out = {};
for (const slug of slugs) {
  const cols = await fetch(
    `${url}/rest/v1/collections?select=slug,title,rule,min_recipes,is_active,seo_description,intro&slug=eq.${slug}`,
    { headers }
  ).then((r) => r.json());
  const ids = await fetch(`${url}/rest/v1/rpc/collection_recipes`, {
    method: "POST",
    headers,
    body: JSON.stringify({ p_slug: slug }),
  }).then((r) => r.json());
  out[slug] = {
    col: cols[0] || cols,
    count: Array.isArray(ids) ? ids.length : ids,
  };
}

const recipes = await fetch(
  `${url}/rest/v1/recipes?select=heat_level,total_time_minutes&status=eq.published&limit=2000`,
  { headers }
).then((r) => r.json());

const heatHist = {};
const timeHist = { null: 0, lte30: 0, gt30: 0 };
for (const r of recipes) {
  const k = String(r.heat_level);
  heatHist[k] = (heatHist[k] || 0) + 1;
  if (r.total_time_minutes == null) timeHist.null += 1;
  else if (r.total_time_minutes <= 30) timeHist.lte30 += 1;
  else timeHist.gt30 += 1;
}

const terms = await fetch(
  `${url}/rest/v1/taxonomy_terms?select=slug,type,name&or=(slug.eq.one-pot,slug.eq.street-food,slug.eq.main,slug.eq.stew,slug.eq.soup)&limit=40`,
  { headers }
).then((r) => r.json());

const ingredients = await fetch(
  `${url}/rest/v1/ingredients?select=slug,name&or=(slug.eq.chilli,slug.eq.scotch-bonnet,slug.eq.habanero,slug.eq.pili-pili,slug.ilike.*chili*,slug.ilike.*chilli*,slug.ilike.*pepper*)&limit=50`,
  { headers }
).then((r) => r.json());

console.log(
  JSON.stringify(
    {
      out,
      publishedSample: recipes.length,
      heatHist,
      timeHist,
      terms,
      ingredients,
    },
    null,
    2
  )
);
