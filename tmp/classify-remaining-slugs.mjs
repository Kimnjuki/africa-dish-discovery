import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug, asciiFoldSlug } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const api = String(env.SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  let from = 0;
  while (true) {
    const res = await fetch(`${api}/rest/v1/${path}&offset=${from}&limit=1000`, { headers });
    if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < 1000) break;
    from += 1000;
  }
  return rows;
}

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,content_rights_status,is_african,ingredients,steps,prep_time_minutes,cook_time_minutes,total_time_minutes"
);
const ready = await fetchAll(
  "recipe_publish_readiness?select=slug,blockers,content_rights_status,is_african,country"
);
const dishes = await fetchAll("dishes?select=slug,name,country");
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const readyBy = new Map(ready.map((r) => [r.slug, r]));
const dishBy = new Map(dishes.map((d) => [d.slug, d]));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);

function fold(s) {
  return asciiFoldSlug(s);
}

function findRecipe(slug) {
  return (
    bySlug.get(slug) ||
    bySlug.get(canonicalRecipeSlug(slug)) ||
    recipes.find((r) => fold(r.slug) === fold(slug)) ||
    null
  );
}

const remaining = [
  ...new Set(
    SOFT404_PATH_REDIRECTS.filter(([, to]) => to.startsWith("/country/") || to === "/countries").map(
      ([from]) => from.replace(/^\/(?:dish|story|recipe)\//, "")
    )
  ),
].sort();

const rows = remaining.map((slug) => {
  const recipe = findRecipe(slug);
  const dish = dishBy.get(slug) || null;
  const base = slug.endsWith("-egypt-mina") ? slug.slice(0, -"-egypt-mina".length) : slug;
  const baseRecipe = bySlug.get(base) || recipes.find((r) => fold(r.slug) === fold(base));
  const publishedPeer = published.find(
    (r) =>
      r.slug === slug ||
      r.slug === canonicalRecipeSlug(slug) ||
      fold(r.slug) === fold(slug) ||
      r.slug === base ||
      fold(r.slug) === fold(base)
  );
  const info = recipe ? readyBy.get(recipe.slug) : null;
  return {
    slug,
    recipe: recipe?.slug || null,
    status: recipe?.status || null,
    rights: recipe?.content_rights_status || null,
    blockers: info?.blockers || null,
    name: recipe?.name || dish?.name || null,
    country: recipe?.country || dish?.country || null,
    publishedPeer: publishedPeer?.slug || null,
    baseRecipe: baseRecipe?.slug || null,
    baseStatus: baseRecipe?.status || null,
    dish: dish?.slug || null,
    ingredients: Array.isArray(recipe?.ingredients) ? recipe.ingredients.length : null,
    steps: Array.isArray(recipe?.steps) ? recipe.steps.length : null,
    shell: existsSync(resolve(root, "public/recipe", fold(slug), "index.html")),
  };
});

const groups = {
  publishedPeer: rows.filter((r) => r.publishedPeer),
  uniqueUnpublished: rows.filter((r) => !r.publishedPeer && r.recipe && r.status !== "published"),
  noRecipe: rows.filter((r) => !r.recipe),
};
console.log(
  JSON.stringify(
    {
      remaining: remaining.length,
      publishedPeer: groups.publishedPeer.length,
      uniqueUnpublished: groups.uniqueUnpublished.length,
      noRecipe: groups.noRecipe.length,
      groups,
    },
    null,
    2
  )
);
