import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
import { RECIPE_SEO_ENRICHMENT } from "../src/lib/recipeSeoEnrichment.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(import.meta.dirname, "..");
for (const line of readFileSync(resolve(root, ".env"), "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const dead = [];
for (const table of [RECIPE_SEO_OVERRIDES, RECIPE_SEO_ENRICHMENT]) {
  for (const slug of Object.keys(table)) {
    const c = canonicalRecipeSlug(slug);
    if (!existsSync(resolve(root, "public", "recipe", c, "index.html"))) dead.push(`${slug} -> ${c}`);
  }
}
console.log("DEAD override/enrichment keys:", dead);

const slugs = [
  "moroccan-roasted-chickpea-and-eggplant-salad",
  "t-burkina-faso",
  "boo-stew-uganda",
  "hssoua",
  "sayadeya-rice",
  "areesh-cheese-with-nigella",
];
const r = await fetch(
  `${url}/rest/v1/recipes?select=slug,name,status,noindex,country,summary,brief_description,ingredients,steps,updated_at,calories,protein&slug=in.(${slugs.join(",")})`,
  { headers }
);
console.log(r.status, JSON.stringify(await r.json(), null, 1).slice(0, 9000));

for (const term of ["inhloko", "khizzou", "benachin", "benechin", "ga%27at", "genfo", "cuscuz", "lerouy", "asfar"]) {
  const q = await fetch(
    `${url}/rest/v1/recipes?select=slug,name,status,country&or=(name.ilike.*${term}*,slug.ilike.*${term}*,summary.ilike.*${term}*)&limit=8`,
    { headers }
  );
  console.log(term, JSON.stringify(await q.json()));
}

