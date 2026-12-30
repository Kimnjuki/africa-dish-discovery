import { readFileSync, writeFileSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import {
  buildDishRecipeIndexes,
  resolveDishRecipeSlug,
} from "../src/lib/dishRecipeRedirect.mjs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = String(env.SUPABASE_URL).replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY);
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  let from = 0;
  while (true) {
    const res = await fetch(`${url}/rest/v1/${path}&offset=${from}&limit=1000`, { headers });
    if (!res.ok) throw new Error(`${path} ${res.status} ${await res.text()}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < 1000) break;
    from += 1000;
  }
  return rows;
}

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,image_url,ingredients,steps,dish_id"
);
const dishes = await fetchAll("dishes?select=id,slug,name,country");

const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const publishedBySlug = new Map(published.map((r) => [r.slug, r]));
const publishedCanon = new Set(published.map((r) => canonicalRecipeSlug(r.slug)));
const indexes = buildDishRecipeIndexes(published);

function cookable(r) {
  if (!r) return false;
  const ings = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
  const steps = Array.isArray(r.steps) ? r.steps.length : 0;
  return Boolean(r.image_url) && ings >= 1 && steps >= 1;
}

const skipPeers = {
  "cassava-leaf-stew-central-africa": "saka-saka-congo",
  "saka-saka-ya-congo": "saka-saka-congo",
  "smoked-fish-saka-saka-congo": "saka-saka-congo",
  "fish-curry-east-africa": "mchuzi-wa-samaki-tanzania",
  "maharage-ya-nazi-tanzania": "coconut-bean-soup-tanzania",
  "pweza-wa-nazi-tanzania": "pweza-wa-nazi-octopus-zanzibar",
  "urojo-zanzibar-mix-tanzania": "urojo-tanzania",
  "wali-na-maharage-ya-nazi": "wali-wa-nazi-tanzania",
  "obushera-uganda": "bushera-uganda",
  "luwombo-steamed-uganda": "luwombo-uganda",
  "luwombo-steamed-in-banana-leaves-uganda": "luwombo-uganda",
  "malewa-uganda": "malewa-smoked-bamboo-uganda",
  "matooke-groundnut-sauce-uganda": "matoke-uganda",
  "matoke-ugandan-banana-stew-uganda": "matoke-banana-stew-uganda",
  "achu-soup-cameroon": "achu-yellow-soup-cameroon",
  "koki-cameroon": "koki-black-eyed-pea-pudding-cameroon",
  "bitterleaf-soup-cameroon": "ndole-cameroon",
  "tibs-ethiopia": "tibs-sizzling-ethiopian",
  "firfir-chechebsa-ethiopia-eritrea": "firfir-ethiopia",
  "millet-porridge-horn-africa": "genfo-ethiopia",
  "kaimati-mahamri-breakfast-kenya-tanzania": "mahamri-kenya",
  "matapa-mozambique": "matata-mozambique",
  "xima-mozambique-staple": "xima-mozambique",
  "chimodho-zimbabwe": "chimodzi-zimbabwe",
  "muriwo-unedovi-zimbabwe": "muriwo-une-dovi-zimbabwe",
  "mopane-worms-zimbabwe": "madora-zimbabwe",
  "dovi-zimbabwe": "dovi-zimbabwe-peanut-stew",
  "ifisashi-peanut-greens-zambia": "ifisashi-zambia",
  "chambo-ya-kuuka-malawi": "chambo-malawi",
  "ndiwo-ya-khwanya-malawi": "ntedza-ndi-khwanya-malawi",
  "t-burkina-faso": "to-burkina-faso",
  "banku-gh": "banku-ghana",
  "isombe-rwanda-drc": "isombe-rwanda",
  "masa-waina-nigeria-north": "masa-nigeria",
  "miyan-kuka-nigeria": "miyan-kuka-baobab-soup-nigeria",
  "ofe-oha-nigeria": "ofe-oha-leaf-soup-nigeria",
  "eru-afang-soup-nigeria-cameroon": "afang-soup-nigeria",
  "moimoi-pap-ng": "moi-moi-nigeria",
  "mahshi-cromb-egypt": "mahshi-cromb-cairo-egypt",
  "rfalfouza-morocco": "rfalfouza-almond-orange-cake-morocco",
  "thiakry-degue-senegal": "thiakry-senegal",
  "vetkoek-mince-south-africa": "vetkoek-south-africa",
  "pepesup-equatorial-guinea": "pepesoup-carne-eq-guinea",
  "zrig-bidhan-mauritania": "zrig-mauritania",
  "dholl-puri-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "dholl-puri-with-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "ladob-sweet-seychelles": "ladob-seychelles",
  "chere-gambia": "chereh-gambia",
  "spinach-stew-car": "ngunza-car-central-african-republic",
  "botswana-seswaa-botswana": "seswaa-botswana",
  "palava-sauce-liberia-ghana": "palava-sauce-liberia",
  "obe-ata-nigerian-red-stew": "obe-ata-nigeria",
};

function findPublished(slug) {
  const peer = skipPeers[slug];
  if (peer && (publishedBySlug.has(peer) || publishedCanon.has(peer))) return peer;
  const canon = canonicalRecipeSlug(slug);
  if (publishedBySlug.has(canon) || publishedCanon.has(canon)) {
    return publishedBySlug.get(canon)?.slug || [...publishedCanon].find((s) => s === canon);
  }
  if (publishedBySlug.has(slug)) return slug;
  const stripped = slug.replace(/-egypt-mina$/, "");
  if (stripped !== slug && (publishedBySlug.has(stripped) || publishedCanon.has(stripped))) {
    return publishedBySlug.get(stripped)?.slug || stripped;
  }
  return null;
}

const nginx = readFileSync("nginx.conf", "utf8");
const dishMap = nginx.match(/map \$lq_dish_path \$lq_dish_recipe_redirect \{([\s\S]*?)\n\}/)?.[1] || "";
const sources = new Map();
for (const line of dishMap.split("\n")) {
  const m = line.match(/^\s+(\/(?:dish|story|recipe)\/\S+)\s+(\/\S+);/);
  if (m && (m[2].startsWith("/country/") || m[2] === "/countries")) sources.set(m[1], m[2]);
}
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (to.startsWith("/country/") || to === "/countries") sources.set(from, to);
}

const classified = [];
for (const [from, to] of [...sources.entries()].sort()) {
  const slug = from.replace(/^\/(?:dish|story|recipe)\//, "");
  const publishedHit = findPublished(slug);
  const recipe = bySlug.get(slug) || bySlug.get(canonicalRecipeSlug(slug)) || bySlug.get(slug.replace(/-egypt-mina$/, ""));
  const dish = dishes.find((d) => d.slug === slug);
  const resolved = dish ? resolveDishRecipeSlug(dish, indexes) : resolveDishRecipeSlug({ slug, name: recipe?.name, country: recipe?.country }, indexes);
  let action = "unresolved";
  let target = "";
  if (publishedHit) {
    action = "redirect-published";
    target = `/recipe/${canonicalRecipeSlug(publishedHit)}`;
  } else if (resolved && (publishedBySlug.has(resolved) || publishedCanon.has(canonicalRecipeSlug(resolved)))) {
    action = "redirect-resolved";
    target = `/recipe/${canonicalRecipeSlug(resolved)}`;
  } else if (recipe && cookable(recipe)) {
    action = recipe.status === "published" && recipe.noindex ? "unhide" : "publish";
    target = `/recipe/${canonicalRecipeSlug(recipe.slug).replace(/-egypt-mina$/, "") || recipe.slug}`;
  }
  classified.push({
    from,
    current: to,
    slug,
    action,
    target,
    recipeStatus: recipe ? `${recipe.status}${recipe.noindex ? "/noindex" : ""}` : "missing",
    recipeName: recipe?.name || dish?.name || "",
    country: recipe?.country || dish?.country || "",
  });
}

const summary = classified.reduce((acc, row) => {
  acc[row.action] = (acc[row.action] || 0) + 1;
  return acc;
}, {});
writeFileSync("tmp/country-redirect-classification.json", JSON.stringify({ summary, classified }, null, 2));
console.log(JSON.stringify({ sources: sources.size, summary, unresolved: classified.filter((r) => r.action === "unresolved").slice(0, 50) }, null, 2));
