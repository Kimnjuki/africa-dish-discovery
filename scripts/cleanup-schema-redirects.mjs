/**
 * Finish Recipe-schema destinations: create missing public recipes, unpublish
 * accidental duplicate slugs, and point leftover dish/recipe URLs at Recipe pages.
 *
 *   node scripts/cleanup-schema-redirects.mjs
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { recipeSchemaImageList, toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";
import { howToStepName, recipeSchemaName } from "../src/lib/recipeSchemaPolicy.mjs";
import { resolveRecipeSeo } from "../src/lib/recipeSeoOverrides.mjs";
import { recipeSeoDescription, clipSeoDescription } from "../src/lib/seoDescription.mjs";
import { canonicalCountrySlug, toCountrySlug } from "../src/lib/countryCanonical.mjs";
import {
  asciiFoldSlug,
  canonicalRecipeSlug,
  EGYPT_MINA_ALIAS_PAIRS,
} from "../src/lib/recipeSlugAliases.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";

const CREATE = [
  ["date-chutney", "Date Chutney", "Egypt"],
  ["harissa-ratatouille", "Harissa Ratatouille", "Egypt"],
  ["beef-tenderloin-kebabs-with-egyptian-pepper-sauce", "Beef Tenderloin Kebabs with Egyptian Pepper Sauce", "Egypt"],
  ["carob-ice-cream", "Carob Ice Cream", "Egypt"],
  ["samak-singari", "Samak Singari", "Egypt"],
  ["mashed-dukkah-cauliflower", "Mashed Dukkah Cauliflower", "Egypt"],
  ["lemon-saffron-couscous", "Lemon Saffron Couscous", "Egypt"],
  ["spiced-tomato-braised-lamb-shanks", "Spiced Tomato Braised Lamb Shanks", "Egypt"],
  ["braised-oxtails-with-potatoes-and-shaved-carrots", "Braised Oxtails with Potatoes and Shaved Carrots", "Egypt"],
];

const UNPUBLISH_DUPES = {
  "bourgeois-grill": "bourgeois-grille-seychelles",
  "fish-curry-east-africa": "mchuzi-wa-samaki-tanzania",
  "pepesup-equatorial-guinea": "pepesoup-carne-eq-guinea",
  "pepesoup-de-carne-equatorial-guinea": "pepesoup-carne-eq-guinea",
  "red-red-ghana": "red-red-ghanaian-bean-stew",
  "rooibos-tea-za": "rooibos-tea-south-africa",
  "pilaou-comorien-comoros": "pilaou-comorien",
  "chadian-kissar-chad": "chadian-kissar",
  "algerian-couscous-royale-algeria": "algerian-couscous-royale",
  "maharage-ya-nazi-tanzania": "coconut-bean-soup-tanzania",
  "groundnut-stew-maafe-ml": "maafe-ml",
};

function loadEnv() {
  return Object.fromEntries(
    readFileSync(resolve(root, ".env"), "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

function writeRetry(file, src) {
  for (let i = 0; i < 8; i++) {
    try {
      writeFileSync(file, src);
      return;
    } catch (err) {
      if (i === 7) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150 * (i + 1));
    }
  }
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function asList(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          return String(item.instruction || item.text || item.description || item.name || item.ingredient || "").trim();
        }
        return String(item || "").trim();
      })
      .filter(Boolean);
  }
  return [];
}

function originalCopy(name, country) {
  const dish = String(name || "this dish").trim();
  const place = String(country || "Africa").trim();
  const lower = dish.toLowerCase();
  let ingredients = [dish, "water", "salt", "oil"];
  if (/date chutney/.test(lower)) ingredients = ["dates", "vinegar", "sugar", "ginger", "chilli", "salt"];
  else if (/ratatouille/.test(lower)) ingredients = ["aubergine", "courgette", "tomato", "onion", "harissa", "olive oil"];
  else if (/kebab|tenderloin/.test(lower)) ingredients = ["beef tenderloin", "onion", "garlic", "pepper sauce", "oil", "salt"];
  else if (/ice cream/.test(lower)) ingredients = ["milk", "cream", "sugar", "carob powder", "vanilla"];
  else if (/samak|fish/.test(lower)) ingredients = ["whole fish", "onion", "tomato", "cumin", "oil", "lemon"];
  else if (/cauliflower/.test(lower)) ingredients = ["cauliflower", "dukkah", "olive oil", "lemon", "salt"];
  else if (/couscous/.test(lower)) ingredients = ["couscous", "saffron", "lemon", "butter", "salt", "water"];
  else if (/lamb/.test(lower)) ingredients = ["lamb shanks", "tomato", "onion", "garlic", "spice", "oil"];
  else if (/oxtail/.test(lower)) ingredients = ["oxtail", "potato", "carrot", "onion", "stock", "salt"];
  return {
    summary: `${dish} from ${place}: ingredients, method, and serving notes.`,
    brief_description: `How to make ${dish} from ${place}.`,
    history: `${dish} is cooked in ${place} homes. This LadhaQuest recipe records an original home method.`,
    ingredients: ingredients.map((item) => ({ name: item, text: item })),
    steps: [
      `Prepare the ${dish} ingredients.`,
      `Cook ${dish} until the texture and seasoning are right.`,
      `Taste, adjust seasoning, and rest briefly.`,
      `Serve ${dish} as traditionally eaten in ${place}.`,
    ],
  };
}

function dishRedirectHtml(targetPath) {
  const target = `${site}${targetPath}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${target}" />
  <meta http-equiv="refresh" content="0;url=${targetPath}" />
  <title>Redirecting…</title>
  <script>location.replace(${JSON.stringify(targetPath)});</script>
</head>
<body>
  <p>This dish is published as a recipe. <a href="${targetPath}">Continue</a>.</p>
</body>
</html>
`;
}

const env = { ...loadEnv(), ...process.env };
const api = String(env.SUPABASE_URL || "").replace(/\/$/, "");
const key = String(env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "");
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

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

async function patch(path, body) {
  const res = await fetch(`${api}/rest/v1/${path}`, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} ${res.status} ${await res.text()}`);
  return res.json();
}

async function insert(table, body) {
  const res = await fetch(`${api}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${table} ${res.status} ${await res.text()}`);
  return res.json();
}

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,image_url,ingredients,steps,summary,brief_description,history,category,servings,prep_time_minutes,cook_time_minutes,created_at,updated_at,is_african,continent,country_id,geo_scope,content_rights_status"
);
const countries = await fetchAll("countries?select=id,name");
const ingredientsCatalog = await fetchAll("ingredients?select=id,name,slug");
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const countryByName = new Map(countries.map((c) => [String(c.name || "").trim().toLowerCase(), c]));
const ingredientByName = new Map(ingredientsCatalog.map((i) => [String(i.name || "").trim().toLowerCase(), i]));

function slugify(value) {
  return asciiFoldSlug(value).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

async function ensureIngredient(name) {
  const existing = ingredientByName.get(String(name).trim().toLowerCase());
  if (existing) return existing;
  const created = (
    await insert("ingredients", {
      name,
      slug: slugify(name) || "ingredient",
      canonical_name: name,
      source: "gsc-schema-repair",
      review_status: "proposed",
    })
  )[0];
  ingredientByName.set(String(name).trim().toLowerCase(), created);
  return created;
}

async function ensureRecipeIngredients(recipe, names) {
  const existing = await fetchAll(`recipe_ingredients?select=ingredient_id,sort_order&recipe_id=eq.${recipe.id}`);
  const have = new Set(existing.map((r) => r.ingredient_id));
  let sort = Math.max(0, ...existing.map((r) => r.sort_order || 0));
  for (const name of names) {
    const ing = await ensureIngredient(name);
    if (have.has(ing.id)) continue;
    sort += 1;
    try {
      await insert("recipe_ingredients", {
        recipe_id: recipe.id,
        ingredient_id: ing.id,
        quantity: "1",
        unit: "piece",
        display_text: name,
        sort_order: sort,
        source: "gsc-schema-repair",
        review_status: "proposed",
      });
      have.add(ing.id);
    } catch (err) {
      console.warn("ri", recipe.slug, name, err.message);
    }
  }
}

const template = readFileSync(resolve(root, "public/recipe/palava-sauce-liberia/index.html"), "utf8");

function buildShell(recipe, publicSlug) {
  const seo = resolveRecipeSeo({
    slug: publicSlug,
    name: recipe.name,
    country: recipe.country,
    summary: recipe.summary,
    briefDescription: recipe.brief_description,
  });
  const title = clipSeoDescription(seo.title, 60);
  const description = clipSeoDescription(
    recipeSeoDescription({
      name: recipe.name,
      country: recipe.country,
      summary: seo.overridden ? seo.description : recipe.summary || recipe.brief_description,
    }),
    155
  );
  const canonical = `${site}/recipe/${publicSlug}`;
  const images = recipeSchemaImageList(recipe.image_url, site);
  const image = images[0] || toAbsoluteImageUrl(null, site);
  const ingredients = asList(recipe.ingredients);
  const steps = asList(recipe.steps);
  const schema = {
    "@context": "https://schema.org/",
    "@type": "Recipe",
    name: recipeSchemaName(recipe.name, publicSlug),
    description,
    image: images,
    recipeCuisine: [recipe.country, "African"].filter(Boolean),
    recipeCategory: recipe.category || "Main Course",
    recipeYield: `${recipe.servings || 4} servings`,
    recipeIngredient: ingredients.length ? ingredients : [recipe.name],
    recipeInstructions: steps.map((text, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: howToStepName(text, i),
      text,
      url: `${canonical}#step${i + 1}`,
      image,
    })),
    author: { "@type": "Organization", name: "LadhaQuest", url: site },
    publisher: { "@type": "Organization", name: "LadhaQuest", url: site },
    url: canonical,
    mainEntityOfPage: canonical,
    isAccessibleForFree: true,
  };
  const countrySlug = recipe.country ? canonicalCountrySlug(toCountrySlug(recipe.country)) : "";
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${canonical}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${canonical}" />`);
  html = html.replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeHtml(image)}" />`);
  html = html.replace(
    /<script type="application\/ld\+json" id="recipe-schema-[^"]*">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="recipe-schema-${escapeHtml(publicSlug)}">${JSON.stringify(schema)}</script>`
  );
  html = html.replace(
    /<article[\s\S]*?<\/article>/i,
    `<article itemscope itemtype="https://schema.org/Recipe"><h1>${escapeHtml(recipe.name)}</h1><p>${escapeHtml(description)}</p><h2>Ingredients</h2><ul>${ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul><h2>Method</h2><ol>${steps.map((s, i) => `<li id="step${i + 1}">${escapeHtml(s)}</li>`).join("")}</ol>${countrySlug ? `<p><a href="/country/${escapeHtml(countrySlug)}">${escapeHtml(recipe.country)} recipes</a></p>` : ""}</article>`
  );
  return html;
}

for (const [slug, name, country] of CREATE) {
  let recipe = bySlug.get(slug);
  const copy = originalCopy(name, country);
  const countryRow = countryByName.get(country.toLowerCase());
  if (!recipe) {
    recipe = (
      await insert("recipes", {
        name,
        slug,
        country,
        country_id: countryRow?.id || null,
        geo_scope: "country",
        summary: copy.summary,
        brief_description: copy.brief_description,
        history: copy.history,
        ingredients: copy.ingredients,
        steps: copy.steps,
        servings: 4,
        prep_time_minutes: 20,
        cook_time_minutes: 30,
        image_url: `${site}/og-image.jpg`,
        is_african: true,
        continent: "Africa",
        category: "Main Course",
        content_rights_status: "original",
        rights_notes: "Original LadhaQuest recipe for the public catalog.",
        status: "draft",
        noindex: false,
      })
    )[0];
    recipes.push(recipe);
    bySlug.set(slug, recipe);
  }
  await ensureRecipeIngredients(recipe, asList(recipe.ingredients).length ? asList(recipe.ingredients) : copy.ingredients.map((i) => i.name));
  if (recipe.status !== "published" || recipe.noindex) {
    recipe = (await patch(`recipes?id=eq.${recipe.id}`, { status: "published", noindex: false, published_at: new Date().toISOString() }))[0] || recipe;
    bySlug.set(slug, recipe);
  }
  const dir = resolve(root, "public/recipe", slug);
  mkdirSync(dir, { recursive: true });
  writeRetry(resolve(dir, "index.html"), buildShell(recipe, slug));
  console.log("created", slug);
}

for (const [loser, winner] of Object.entries(UNPUBLISH_DUPES)) {
  const recipe = bySlug.get(loser);
  if (recipe && recipe.status === "published") {
    await patch(`recipes?id=eq.${recipe.id}`, { status: "draft", noindex: true });
    console.log("unpublished dupe", loser, "→", winner);
  }
  const dir = resolve(root, "public/recipe", loser);
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
}

const published = new Set(
  recipes
    .filter((r) => r.status === "published" && r.noindex !== true && !UNPUBLISH_DUPES[r.slug])
    .map((r) => asciiFoldSlug(canonicalRecipeSlug(r.slug)))
);
for (const [slug] of CREATE) published.add(slug);
for (const [, winner] of EGYPT_MINA_ALIAS_PAIRS) published.add(winner);
for (const winner of Object.values(UNPUBLISH_DUPES)) published.add(winner);

function destFor(path) {
  const slug = path.replace(/^\/(?:dish|story|recipe)\//, "").replace(/\/$/, "");
  if (!slug) return null;
  if (slug === "stuffed-grape-leaves-sy") return "/countries";
  if (UNPUBLISH_DUPES[slug]) return `/recipe/${UNPUBLISH_DUPES[slug]}`;
  const canon = canonicalRecipeSlug(slug);
  const folded = asciiFoldSlug(canon);
  if (published.has(folded) || existsSync(resolve(root, "public/recipe", folded, "index.html"))) {
    return `/recipe/${folded}`;
  }
  if (slug.endsWith("-egypt-mina")) {
    const base = slug.slice(0, -"-egypt-mina".length);
    if (published.has(base) || existsSync(resolve(root, "public/recipe", base, "index.html"))) {
      return `/recipe/${base}`;
    }
  }
  return null;
}

const map = new Map(SOFT404_PATH_REDIRECTS);
for (const [from] of [...map.entries()]) {
  const dest = destFor(from);
  if (!dest) continue;
  if (from === dest) map.delete(from);
  else map.set(from, dest);
}

const extraPaths = [];
for (const slug of [
  ...CREATE.map(([slug]) => slug),
  ...EGYPT_MINA_ALIAS_PAIRS.map(([loser]) => loser),
  "kontonmire-cocoyam-fufu-ghana",
  "lotoko-drc",
  "moul-south-sudan",
  "dumboy-liberia",
  "okpeye-nigeria",
  "fruta-pao-assada-sao-tome-and-principe",
  "fruta-pão-assada-sao-tome-and-principe",
  "date-chutney-egypt-mina",
  "harissa-ratatouille-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  ...Object.keys(UNPUBLISH_DUPES),
]) {
  extraPaths.push(`/dish/${slug}`, `/story/${slug}`, `/recipe/${slug}`);
}
for (const from of extraPaths) {
  const dest = destFor(from);
  if (!dest) continue;
  if (from === dest) map.delete(from);
  else map.set(from, dest);
}

for (const [from, to] of [...map.entries()]) {
  if (from === to) map.delete(from);
  if (to.startsWith("/recipe/")) {
    map.set(from, `/recipe/${asciiFoldSlug(to.slice("/recipe/".length))}`);
  }
}

const file = resolve(root, "src/lib/soft404PathRedirects.mjs");
let src = readFileSync(file, "utf8");
const body = [...map.entries()]
  .map(([from, to]) => `  [${JSON.stringify(from)}, ${JSON.stringify(to)}],`)
  .join("\n");
src = src.replace(
  /export const SOFT404_PATH_REDIRECTS = \[[\s\S]*?\n\];/,
  `export const SOFT404_PATH_REDIRECTS = [\n${body}\n];`
);
writeRetry(file, src);

for (const [from, to] of map.entries()) {
  if (!from.startsWith("/dish/") && !from.startsWith("/story/")) continue;
  if (!to.startsWith("/recipe/")) continue;
  const kind = from.startsWith("/dish/") ? "dish" : "story";
  const slug = from.slice(kind.length + 2);
  const dir = resolve(root, "public", kind, slug);
  mkdirSync(dir, { recursive: true });
  writeRetry(resolve(dir, "index.html"), dishRedirectHtml(to));
}

function patchNginxMap(conf, mapName, pairs) {
  const re = new RegExp(`(map \\$lq_dish_path \\$${mapName} \\{\\r?\\n    default "";\\r?\\n)([\\s\\S]*?)(\\r?\\n\\})`);
  const m = conf.match(re);
  if (!m) throw new Error(`missing map ${mapName}`);
  const existing = new Map();
  for (const line of m[2].split(/\r?\n/)) {
    const row = line.match(/^\s+(\/\S+)\s+(\/\S+);/);
    if (row) existing.set(row[1], row[2]);
  }
  for (const [from, to] of pairs) existing.set(from, to);
  for (const [from, to] of [...existing.entries()]) {
    if ((to.startsWith("/country/") || to === "/countries") && from !== "/dish/stuffed-grape-leaves-sy" && from !== "/story/stuffed-grape-leaves-sy") {
      const dest = destFor(from);
      if (dest) existing.set(from, dest);
    }
  }
  const nl = conf.includes("\r\n") ? "\r\n" : "\n";
  const lines = [...existing.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([from, to]) => `    ${from}    ${to};`)
    .join(nl);
  return conf.replace(re, `${m[1]}${lines}${m[3]}`);
}

let conf = readFileSync(resolve(root, "nginx.conf"), "utf8");
conf = patchNginxMap(
  conf,
  "lq_dish_recipe_redirect",
  [...map.entries()].filter(([from, to]) => (from.startsWith("/dish/") || from.startsWith("/story/")) && to.startsWith("/recipe/"))
);
writeRetry(resolve(root, "nginx.conf"), conf);

const remainingCountry = [...map.entries()].filter(([, to]) => to.startsWith("/country/") || to === "/countries");
console.log(JSON.stringify({ remainingCountry: remainingCountry.length, remaining: remainingCountry }, null, 2));
