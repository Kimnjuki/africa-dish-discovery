/**
 * Post-build SEO prerender: write crawler-friendly HTML shells for recipe URLs.
 * Each shell keeps the SPA boot scripts and injects unique title/description/
 * canonical/OG/JSON-LD + noscript body so Google can index without waiting on JS.
 *
 * Run after `vite build` (writes into dist/). Skips gracefully if env/API missing.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRecipeSeo, toCanonicalUrl } from "../src/lib/recipeSeoOverrides.mjs";
import { getRecipeSeoEnrichment } from "../src/lib/recipeSeoEnrichment.mjs";
import { ATLAS_FAQS, ATLAS_SEO, ATLAS_WINNER_CLUSTERS } from "../src/lib/atlasSeo.mjs";
import { recipeSchemaImageList, toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";
import { buildRecipeKeywords } from "../src/lib/recipeSchemaKeywords.mjs";
import { buildRecipeNutrition } from "../src/lib/recipeSchemaNutrition.mjs";
import { resolveRecipeTimes, toIsoDuration } from "../src/lib/recipeSchemaTimes.mjs";
import { buildRecipeVideoObject } from "../src/lib/recipeSchemaVideo.mjs";
import { getHubSeoContent } from "../src/lib/hubSeoContent.mjs";
import { SEO_PILLARS } from "../src/lib/seoPillars.mjs";
import { COMPARISON_GUIDES } from "../src/lib/comparisonGuides.mjs";
import {
  buildDishRecipeIndexes,
  resolveDishRecipeSlug,
} from "../src/lib/dishRecipeRedirect.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import { canonicalizeInternalHref } from "../src/lib/publicInternalHref.mjs";
import {
  canonicalCountrySlug,
  countryDisplayName,
  INDEXABLE_AFRICAN_COUNTRY_SLUGS,
} from "../src/lib/countryCanonical.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { getCountryGuide } from "../src/data/countryGuides.mjs";
import { collectAlternateNames } from "../src/lib/localDishNames.mjs";
import {
  howToStepName,
  recipeCuisineValues,
  recipeSchemaName,
  schemaAggregateRating,
} from "../src/lib/recipeSchemaPolicy.mjs";
import { HUB_META, HOME_DESCRIPTION } from "../src/lib/hubMeta.mjs";
import { collectionSeoDescription } from "../src/lib/collectionSeo.mjs";
import { recipeSeoDescription } from "../src/lib/seoDescription.mjs";

/** Soft-404 / encyclopedia dish paths that must never ship as indexable 200 shells. */
const SOFT404_DISH_TO_RECIPE = new Map(
  SOFT404_PATH_REDIRECTS.filter(([from]) => from.startsWith("/dish/")).map(([from, to]) => [
    from.slice("/dish/".length),
    to,
  ])
);

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const distDir = resolve(root, "dist");
const publicDir = resolve(root, "public");
const site = "https://www.ladhaquest.com";

function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Keep mailbox addresses crawlable without Cloudflare /cdn-cgi/l/email-protection 404s. */
function escapeHtmlWithEmailOff(s) {
  return escapeHtml(s).replace(
    /([a-z0-9._%+-]+@ladhaquest\.com)/gi,
    "<!--email_off-->$1<!--/email_off-->"
  );
}

function publicRecipeHref(slug) {
  return canonicalizeInternalHref(`/recipe/${slug}`);
}

function countryHubSlug(countryName) {
  return canonicalCountrySlug(countryName);
}

function stripHtml(s) {
  return String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** Format a single ingredient/step object into crawlable plain text. */
function listItemText(item) {
  if (typeof item === "string") return item.trim();
  if (!item || typeof item !== "object") return "";

  // HowTo / step shapes
  const stepish = String(
    item.text || item.instruction || item.description || ""
  ).trim();
  if (stepish) return stepish;

  // Ingredient shapes: { item|name|ingredient, quantity|amount, unit }
  const qty = item.quantity ?? item.amount;
  const unit = item.unit ? ` ${item.unit}` : "";
  const name = String(item.name || item.ingredient || item.item || "").trim();
  if (qty != null && String(qty).trim() && name) {
    return `${String(qty).trim()}${unit} ${name}`.trim();
  }
  return name;
}

function asList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map(listItemText).filter(Boolean);
  }
  if (typeof value === "string") {
    try {
      return asList(JSON.parse(value));
    } catch {
      return value.split(/\n/).map((l) => l.trim()).filter(Boolean);
    }
  }
  return [];
}

function publicSupabase() {
  const path = resolve(root, "src/integrations/supabase/client.ts");
  if (!existsSync(path)) return {};
  const src = readFileSync(path, "utf8");
  return {
    url: src.match(/SUPABASE_URL = "([^"]+)"/)?.[1] || "",
    key: src.match(/SUPABASE_PUBLISHABLE_KEY = "([^"]+)"/)?.[1] || "",
  };
}

function isHttpUrl(value) {
  try {
    const u = new URL(String(value).trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function firstHttpUrl(...candidates) {
  for (const c of candidates) {
    const v = String(c || "").trim().replace(new RegExp("/+$"), "");
    if (v && isHttpUrl(v)) return v;
  }
  return "";
}

function firstApiKey(...candidates) {
  for (const c of candidates) {
    const v = String(c || "").trim();
    if (v && v.startsWith("eyJ")) return v;
  }
  for (const c of candidates) {
    const v = String(c || "").trim();
    if (v && !isHttpUrl(v) && v.length > 20) return v;
  }
  return "";
}

const env = { ...loadEnv(), ...process.env };
const pub = publicSupabase();
// Coolify may inject a key into SUPABASE_URL — only accept real http(s) URLs.
const url = firstHttpUrl(env.SUPABASE_URL, env.VITE_SUPABASE_URL, pub.url);
const key = firstApiKey(
  env.SUPABASE_SECRET_KEY,
  env.SUPABASE_SERVICE_ROLE_KEY,
  env.SUPABASE_PUBLISHABLE_KEY,
  env.VITE_SUPABASE_PUBLISHABLE_KEY,
  pub.key
);

if (!existsSync(distDir)) {
  console.warn("prerender-seo: dist/ missing — run vite build first");
  process.exit(0);
}

const indexHtmlPath = resolve(distDir, "index.html");
if (!existsSync(indexHtmlPath)) {
  console.warn("prerender-seo: dist/index.html missing");
  process.exit(0);
}

// Ensure sitemap artifacts from public/ are present in dist (already copied by Vite).
const publicOg = resolve(root, "public/og-image.jpg");
if (existsSync(publicOg) && !existsSync(resolve(distDir, "og-image.jpg"))) {
  copyFileSync(publicOg, resolve(distDir, "og-image.jpg"));
}

/** Keep titles ≤ ~60 chars so SERP snippets are not truncated. */
const hubs = [
  ["recipes", HUB_META["/recipes"].title, HUB_META["/recipes"].description, HUB_META["/recipes"].h1],
  ["recipe-index", HUB_META["/recipe-index"].title, HUB_META["/recipe-index"].description, HUB_META["/recipe-index"].h1],
  ["countries", HUB_META["/countries"].title, HUB_META["/countries"].description, HUB_META["/countries"].h1],
  ["continents", HUB_META["/continents"].title, HUB_META["/continents"].description, HUB_META["/continents"].h1],
  ["atlas", ATLAS_SEO.title, ATLAS_SEO.description, ATLAS_SEO.h1],
  ["cuisine-map", HUB_META["/cuisine-map"].title, HUB_META["/cuisine-map"].description, HUB_META["/cuisine-map"].h1],
  ["meals", HUB_META["/meals"].title, HUB_META["/meals"].description, HUB_META["/meals"].h1],
  ["ingredients", HUB_META["/ingredients"].title, HUB_META["/ingredients"].description, HUB_META["/ingredients"].h1],
  ["blog", HUB_META["/blog"].title, HUB_META["/blog"].description, HUB_META["/blog"].h1],
  ["about", HUB_META["/about"].title, HUB_META["/about"].description, HUB_META["/about"].h1],
  ["contact", HUB_META["/contact"].title, HUB_META["/contact"].description, HUB_META["/contact"].h1],
  ["install", "Install LadhaQuest | Offline Recipes", "Install LadhaQuest on your phone for offline access to authentic African recipes, cook mode, and saved dishes when the network drops.", "Install LadhaQuest"],
  ["privacy-policy", "Privacy Policy | How LadhaQuest Uses Data", "How LadhaQuest collects, uses, and protects personal information, cookies, analytics, and advertising.", "Privacy Policy"],
  ["cookies", "Cookie Policy | LadhaQuest", "How LadhaQuest uses cookies for essential features, analytics, and advertising including Google AdSense.", "Cookie Policy"],
  ["terms-of-service", "Terms of Service | Using LadhaQuest", "The terms that apply when you browse recipes, create accounts, or use LadhaQuest tools.", "Terms of Service"],
  ["academy", HUB_META["/academy"].title, HUB_META["/academy"].description, HUB_META["/academy"].h1],
  ["collections", HUB_META["/collections"].title, HUB_META["/collections"].description, HUB_META["/collections"].h1],
  ["fuel-saving-cooking", HUB_META["/fuel-saving-cooking"].title, HUB_META["/fuel-saving-cooking"].description, HUB_META["/fuel-saving-cooking"].h1],
  ["guides", HUB_META["/guides"].title, HUB_META["/guides"].description, HUB_META["/guides"].h1],
  ["press", HUB_META["/press"].title, HUB_META["/press"].description, HUB_META["/press"].h1],
  ["coverage", HUB_META["/coverage"].title, HUB_META["/coverage"].description, HUB_META["/coverage"].h1],
  ["cooking-companion", HUB_META["/cooking-companion"].title, HUB_META["/cooking-companion"].description, HUB_META["/cooking-companion"].h1],
  ["corrections", HUB_META["/corrections"].title, HUB_META["/corrections"].description, HUB_META["/corrections"].h1],
  ["open-data", HUB_META["/open-data"].title, HUB_META["/open-data"].description, HUB_META["/open-data"].h1],
];

async function fetchAfricanRecipes() {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    const res = await fetch(
      // Native/local names live on dishes — embed so prerender titles + schema get alternateName.
      `${url}/rest/v1/recipes?select=id,slug,name,dish_id,summary,brief_description,country,image_url,prep_time,prep_time_minutes,cook_time,cook_time_minutes,servings,ingredients,steps,cuisine_type,category,calories,protein,carbs,fats,tags,dietary_tags,occasion_tags,updated_at,created_at,is_african,continent,status,noindex,dishes(original_name_native,phonetic_spelling,primary_tribe_ethnicity)&or=(is_african.eq.true,continent.eq.Africa)&slug=not.is.null&status=eq.published&noindex=eq.false&order=slug.asc&offset=${from}&limit=${pageSize}`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Range: `${from}-${from + pageSize - 1}`,
        },
      }
    );
    if (!res.ok) throw new Error(`recipes fetch ${res.status}`);
    const batch = await res.json();
    if (!Array.isArray(batch) || !batch.length) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

/** Map recipe_id → { average, count } from real community ratings only. */
async function fetchRatingsByRecipeId() {
  const pageSize = 1000;
  let from = 0;
  const map = new Map();
  while (true) {
    const res = await fetch(
      `${url}/rest/v1/recipe_ratings_summary?select=recipe_id,average_rating,total_reviews&total_reviews=gt.0&offset=${from}&limit=${pageSize}`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Range: `${from}-${from + pageSize - 1}`,
        },
      }
    );
    if (!res.ok) {
      console.warn(`prerender-seo: ratings fetch ${res.status} — continuing without aggregateRating`);
      return map;
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || !batch.length) break;
    for (const row of batch) {
      const count = Number(row.total_reviews) || 0;
      const average = Number(row.average_rating) || 0;
      if (row.recipe_id && count > 0 && average > 0) {
        map.set(row.recipe_id, { average, count });
      }
    }
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return map;
}

async function fetchDishes() {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    const res = await fetch(
      `${url}/rest/v1/dishes?select=id,slug,name,summary,country,continent,cultural_significance,original_name_native,region,updated_at,created_at&slug=not.is.null&order=slug.asc&offset=${from}&limit=${pageSize}`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Range: `${from}-${from + pageSize - 1}`,
        },
      }
    );
    if (!res.ok) throw new Error(`dishes fetch ${res.status}`);
    const batch = await res.json();
    if (!Array.isArray(batch) || !batch.length) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

async function fetchPublishedBlogPosts() {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    const res = await fetch(
      `${url}/rest/v1/blog_posts?select=slug,title,excerpt&is_published=eq.true&slug=not.is.null&order=slug.asc&offset=${from}&limit=${pageSize}`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Range: `${from}-${from + pageSize - 1}`,
        },
      }
    );
    if (!res.ok) {
      console.warn(`prerender-seo: blog fetch ${res.status} — using static posts only`);
      return [];
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || !batch.length) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

function dishRedirectHtml(targetPath) {
  const raw = targetPath.startsWith("/") ? targetPath : `/recipe/${targetPath}`;
  const path = canonicalizeInternalHref(raw) || raw;
  const target = `${site}${path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${target}" />
  <meta http-equiv="refresh" content="0;url=${escapeHtml(path)}" />
  <title>Redirecting…</title>
  <script>location.replace(${JSON.stringify(path)});</script>
</head>
<body>
  <p>This dish is published as a recipe. <a href="${escapeHtml(path)}">Continue</a>.</p>
</body>
</html>`;
}

function writeDishRecipeRedirectMap(pairs) {
  const nginxPath = resolve(root, "nginx.conf");
  if (!existsSync(nginxPath)) return;
  let conf = readFileSync(nginxPath, "utf8");
  const start = "# BEGIN_AUTO_DISH_RECIPE_REDIRECTS";
  const end = "# END_AUTO_DISH_RECIPE_REDIRECTS";
  const i = conf.indexOf(start);
  const j = conf.indexOf(end);
  if (i < 0 || j < 0 || j < i) {
    console.warn("prerender-seo: dish→recipe redirect markers missing in nginx.conf");
    return;
  }
  // Mirror dish→recipe as story→recipe so /story/* one-hops via the server map.
  const expanded = [];
  const seen = new Set();
  for (const [dishPath, recipePath] of pairs) {
    for (const from of [dishPath, dishPath.replace(/^\/dish\//, "/story/")]) {
      if (seen.has(from)) continue;
      seen.add(from);
      expanded.push([from, recipePath]);
    }
  }
  const lines = expanded
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([fromPath, recipePath]) => `    ${fromPath}    ${recipePath};`)
    .join("\n");
  const block = `${start}
# Use decoded $uri (not $request_uri) so UTF-8 dish/story slugs match map keys.
# /story/{slug} mirrors /dish/{slug} → one-hop 301 to /recipe/*.
map $uri $lq_dish_path {
    ~^(?<path>.+)/$  $path;
    default          $uri;
}
map $lq_dish_path $lq_dish_recipe_redirect {
    default "";
${lines}
}
${end}`;
  conf = conf.slice(0, i) + block + conf.slice(j + end.length);
  writeFileSync(nginxPath, conf);
}

function clipMeta(text, max = 155) {
  const clean = stripHtml(text);
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const cut = Math.max(sliced.lastIndexOf(". "), sliced.lastIndexOf(" "));
  return `${(cut > 60 ? sliced.slice(0, cut) : sliced).trim()}…`;
}

function dishJoin(recipe) {
  const d = recipe?.dishes;
  if (!d) return null;
  return Array.isArray(d) ? d[0] || null : d;
}

function withLocalNames(recipe) {
  const dish = dishJoin(recipe);
  const alternates = collectAlternateNames({
    name: recipe?.name,
    local_names: recipe?.local_names,
    original_name_native: dish?.original_name_native,
  });
  return {
    ...recipe,
    local_names: alternates.length ? alternates : recipe?.local_names || null,
    original_name_native: dish?.original_name_native || null,
    ethnic_group: dish?.primary_tribe_ethnicity || recipe?.ethnic_group || null,
  };
}

function injectMeta(html, recipeRaw, rating = null) {
  const recipe = withLocalNames(recipeRaw);
  const localName = Array.isArray(recipe.local_names) ? recipe.local_names[0] : "";
  const seo = resolveRecipeSeo({
    slug: recipe.slug,
    name: recipe.name,
    country: recipe.country,
    summary: recipe.summary,
    briefDescription: recipe.brief_description,
    localName,
    localNames: recipe.local_names,
  });
  const title = clipMeta(seo.title, 60);
  const description = clipMeta(
    recipeSeoDescription({
      name: recipe.name,
      country: recipe.country,
      summary: seo.overridden
        ? seo.description
        : recipe.summary ||
          recipe.brief_description ||
          `Authentic ${recipe.country || "African"} recipe for ${recipe.name}${
            localName ? ` (${localName})` : ""
          }. Ingredients, steps, and cultural context on LadhaQuest.`,
    })
  );
  // Always self-canonical the ASCII/alias winner — never bake loser slugs into shells
  // (GSC: "Duplicate, Google chose different canonical than user").
  const publicSlug = canonicalRecipeSlug(recipe.slug);
  const canonical = toCanonicalUrl(`/recipe/${publicSlug}`);
  const images = recipeSchemaImageList(recipe.image_url, site);
  const image = images[0] || toAbsoluteImageUrl(null, site);
  const ingredients = asList(recipe.ingredients).slice(0, 40);
  const steps = asList(recipe.steps).slice(0, 30);
  const times = resolveRecipeTimes(recipe);
  const prepTime = toIsoDuration(times.prep);
  const cookTime = toIsoDuration(times.cook, { allowZero: times.cookIsZero });
  const totalTime = toIsoDuration(times.total);
  const alternateName = collectAlternateNames(recipe);

  const schema = {
    "@context": "https://schema.org/",
    "@type": "Recipe",
    name: recipeSchemaName(recipe.name, publicSlug),
    description,
    image: images,
    recipeCuisine: recipeCuisineValues(recipe),
    recipeCategory: recipe.category || "Main Course",
    recipeYield: `${recipe.servings || 4} servings`,
    ...(prepTime ? { prepTime } : {}),
    ...(cookTime ? { cookTime } : {}),
    ...(totalTime ? { totalTime } : {}),
    ...(alternateName.length ? { alternateName } : {}),
    recipeIngredient: ingredients,
    recipeInstructions: steps.map((text, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      // Descriptive name — GSC Guided Recipes flags empty / "Step N" as missing name.
      name: howToStepName(text, i),
      text,
      url: `${canonical}#step${i + 1}`,
      // Google recommends image or video on HowToStep; use recipe hero when no step photo.
      image: image,
    })),
    keywords: buildRecipeKeywords(recipe),
    author: { "@type": "Organization", name: "LadhaQuest", url: site },
    publisher: { "@type": "Organization", name: "LadhaQuest", url: site },
    url: canonical,
    mainEntityOfPage: canonical,
    isAccessibleForFree: true,
    datePublished: recipe.created_at || undefined,
    dateModified: recipe.updated_at || recipe.created_at || undefined,
  };

  const nutrition = buildRecipeNutrition(recipe);
  if (nutrition) schema.nutrition = nutrition;

  // Real reviews only, and only once there are enough to be a rating (not one vote).
  const aggregateRating = schemaAggregateRating(rating);
  if (aggregateRating) schema.aggregateRating = aggregateRating;

  // Only emit Recipe.video from a real video_url — never invent embeds for SEO.
  const video = buildRecipeVideoObject({
    videoUrl: recipe.video_url,
    recipeName: schema.name,
    description,
    uploadDate: recipe.created_at,
    thumbnailFallback: image,
  });
  if (video) schema.video = video;

  const enrichment = getRecipeSeoEnrichment(recipe.slug);
  const faqBlock =
    enrichment?.faqs?.length > 0
      ? `<h2>Frequently asked questions</h2>
    <dl>${enrichment.faqs
      .map(
        (f) =>
          `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`
      )
      .join("")}</dl>`
      : "";
  const linkBlock =
    enrichment?.internalLinks?.length > 0
      ? `<h2>Explore related dishes</h2>
    <ul>${enrichment.internalLinks
      .map(
        (l) =>
          `<li><a href="${site}${escapeHtml(canonicalizeInternalHref(l.href))}">${escapeHtml(l.label)}</a></li>`
      )
      .join("")}</ul>`
      : "";
  // Do not link /dish/{slug} from recipe shells — nginx 301s those to /recipe/*
  // and GSC lists them under "Page with redirect".
  const dishLink = "";

  const faqSchema =
    enrichment?.faqs?.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: enrichment.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }
      : null;

  const nutritionBlock = nutrition
    ? `<h2>Nutrition (estimated per serving)</h2>
    <ul>
      ${nutrition.calories ? `<li>Calories: ${escapeHtml(String(nutrition.calories).replace(/ calories$/i, ""))}</li>` : ""}
      ${nutrition.proteinContent ? `<li>Protein: ${escapeHtml(nutrition.proteinContent)}</li>` : ""}
      ${nutrition.carbohydrateContent ? `<li>Carbs: ${escapeHtml(nutrition.carbohydrateContent)}</li>` : ""}
      ${nutrition.fatContent ? `<li>Fat: ${escapeHtml(nutrition.fatContent)}</li>` : ""}
    </ul>`
    : "";

  // Visible recipe body for crawlers. Putting this only in <noscript> left the
  // homepage hub copy under <main>, which Google treats as a soft-404 / refuses to index.
  const articleBody = `
    <h1>${escapeHtml(recipe.name)}</h1>
    <p>${escapeHtml(description)}</p>
    <p><strong>Country:</strong> ${escapeHtml(recipe.country || "Africa")}${
      recipe.category ? ` · <strong>Category:</strong> ${escapeHtml(recipe.category)}` : ""
    }</p>
    ${
      times.prep || times.cook
        ? `<p><strong>Time:</strong> ${
            times.prep ? `${times.prep} min prep` : ""
          }${times.prep && times.cook ? " · " : ""}${
            times.cook != null ? `${times.cook} min cook` : ""
          }${recipe.servings ? ` · ${escapeHtml(String(recipe.servings))} servings` : ""}</p>`
        : ""
    }
    ${nutritionBlock}
    <h2>Ingredients</h2>
    <ul>${
      ingredients.length
        ? ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join("")
        : "<li>See the full recipe on LadhaQuest for the ingredient list.</li>"
    }</ul>
    <h2>Method</h2>
    <ol>${
      steps.length
        ? steps.map((s, i) => `<li id="step${i + 1}">${escapeHtml(s)}</li>`).join("")
        : "<li>Open the full recipe for step-by-step instructions.</li>"
    }</ol>
    ${faqBlock}
    ${linkBlock}
    ${dishLink}
    <p><a href="${canonical}">View full interactive recipe on LadhaQuest</a></p>
  `;

  const recipeMain = `<main>
          <article itemscope itemtype="https://schema.org/Recipe">
            ${articleBody}
          </article>
        </main>`;

  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="article" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(image)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="LadhaQuest" />`
  );
  out = out.replace(
    /<meta\s+name="author"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="author" content="LadhaQuest" />`
  );
  out = out.replace(
    /<meta\s+name="apple-mobile-web-app-title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="apple-mobile-web-app-title" content="LadhaQuest" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`
  );

  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
  const schemaScripts = [
    `<script type="application/ld+json" id="recipe-schema-${escapeHtml(recipe.slug || "")}">${JSON.stringify(schema)}</script>`,
    faqSchema
      ? `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  out = out.replace("</head>", `${schemaScripts}\n</head>`);

  // Always replace homepage hub <main> with the recipe article (visible to Googlebot).
  out = injectSeoMain(out, recipeMain);

  return out;
}

function publishHtml(urlPath, html) {
  const rel = urlPath.replace(/^\/+|\/+$/g, "");
  if (!rel || rel.includes("..")) return;
  for (const rootDir of [distDir, publicDir]) {
    const dir = resolve(rootDir, rel);
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, "index.html"), html);
  }
}

const SEO_SHELL_HEADER = `<header>
          <p><a href="/">LadhaQuest</a> — Africa-first recipes</p>
          <nav aria-label="Primary">
            <ul>
              <li><a href="/recipe-index">Recipe index</a></li>
              <li><a href="/recipes">Browse recipes</a></li>
              <li><a href="/countries">Recipes by country</a></li>
              <li><a href="/continents">African regions</a></li>
              <li><a href="/atlas">Dish atlas</a></li>
              <li><a href="/best">Best African dishes</a></li>
              <li><a href="/cite">Cite LadhaQuest</a></li>
              <li><a href="/cuisine-map">Cuisine map</a></li>
              <li><a href="/meals">Meals</a></li>
              <li><a href="/blog">Food blog</a></li>
              <li><a href="/collections">Seasonal collections</a></li>
              <li><a href="/fuel-saving-cooking">Fuel-saving cooking</a></li>
              <li><a href="/guides">Cooking guides</a></li>
              <li><a href="/tanzanian-recipes">Tanzanian recipes</a></li>
              <li><a href="/zambian-recipes">Zambian recipes</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>`;

function exploreListHtml(canonical) {
  return `<h2>Explore LadhaQuest</h2>
          <ul>
            <li><a href="/best">Best African dishes</a></li>
            <li><a href="/atlas">African food atlas</a></li>
            <li><a href="/cite">Cite LadhaQuest</a></li>
            <li><a href="/cuisine-map">Cuisine map</a></li>
            <li><a href="/recipes">Browse recipes</a></li>
            <li><a href="/recipe-index">Recipe index</a></li>
            <li><a href="/countries">Recipes by country</a></li>
            <li><a href="/continents">African regions</a></li>
            <li><a href="/blog">Food blog</a></li>
            <li><a href="/collections">Seasonal collections</a></li>
            <li><a href="/fuel-saving-cooking">Fuel-saving cooking</a></li>
            <li><a href="/guides">Cooking guides</a></li>
            <li><a href="/tanzanian-recipes">Tanzanian recipes</a></li>
            <li><a href="/zambian-recipes">Zambian recipes</a></li>
            <li><a href="${canonical}">Canonical page</a></li>
          </ul>`;
}

function comparisonTableHtml(table) {
  if (!table?.columns?.length || !table?.rows?.length) return "";
  const head = table.columns
    .map((column) => `<th scope="col">${escapeHtml(column)}</th>`)
    .join("");
  const body = table.rows
    .map(
      (row) =>
        `<tr>${row
          .map((cell, index) =>
            index === 0
              ? `<th scope="row">${escapeHtml(cell)}</th>`
              : `<td>${escapeHtml(cell)}</td>`
          )
          .join("")}</tr>`
    )
    .join("");
  const caption = table.caption
    ? `<caption>${escapeHtml(table.caption)}</caption>`
    : "";
  return `<table>${caption}<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function richGuideMain({ h1, intro, directAnswer, sections, faqs, links, canonical, table }) {
  const sectionHtml = (sections || [])
    .map((section) => {
      const h2 = section.heading ? `<h2>${escapeHtml(section.heading)}</h2>` : "";
      const paras = (section.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("\n");
      return `${h2}\n${paras}`;
    })
    .join("\n");
  const tableHtml = comparisonTableHtml(table);
  const faqHtml =
    faqs && faqs.length
      ? `<h2>Frequently asked questions</h2>
          <dl>${faqs
            .map(
              (f) =>
                `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`
            )
            .join("")}</dl>`
      : "";
  const linkHtml =
    links && links.length
      ? `<h2>Explore related pages</h2><ul>${links
          .map((l) => `<li><a href="${escapeHtml(canonicalizeInternalHref(l.href))}">${escapeHtml(l.label)}</a></li>`)
          .join("")}</ul>`
      : exploreListHtml(canonical);
  return `<main>
          <h1>${escapeHtml(h1)}</h1>
          ${directAnswer ? `<p><strong>${escapeHtml(directAnswer)}</strong></p>` : ""}
          ${tableHtml || ""}
          ${intro ? `<p>${escapeHtml(intro)}</p>` : ""}
          ${sectionHtml}
          ${faqHtml}
          ${linkHtml}
        </main>`;
}

function hubMainHtml(path, { h1, description, canonical }) {
  const key = path.startsWith("/") ? path : `/${path}`;
  const hub = getHubSeoContent(key);
  const pillar = SEO_PILLARS.find((p) => p.path === key);
  const comparison = COMPARISON_GUIDES.find((g) => g.path === key);

  if (pillar) {
    return richGuideMain({
      h1: pillar.h1,
      intro: pillar.intro,
      directAnswer: pillar.directAnswer,
      sections: pillar.sections,
      faqs: pillar.faqs,
      links: [
        ...(pillar.relatedCountries || []),
        ...(pillar.relatedPillars || []),
      ],
      canonical,
    });
  }
  if (comparison) {
    return richGuideMain({
      h1: comparison.h1,
      intro: comparison.intro,
      directAnswer: comparison.directAnswer,
      sections: comparison.sections,
      faqs: comparison.faqs,
      links: [...comparison.recipeLinks, ...comparison.related],
      table: comparison.table,
      canonical,
    });
  }

  const heading = escapeHtml(hub?.h1 || h1);
  if (hub) {
    const sections = hub.sections
      .map((section) => {
        const h2 = section.heading
          ? `<h2>${escapeHtml(section.heading)}</h2>`
          : "";
        const paras = section.paragraphs
          .map((p) => `<p>${escapeHtmlWithEmailOff(p)}</p>`)
          .join("\n");
        const links =
          section.links && section.links.length
            ? `<ul>${section.links
                .map(
                  (l) =>
                    `<li><a href="${escapeHtml(canonicalizeInternalHref(l.href) || l.href)}">${escapeHtml(l.label)}</a></li>`
                )
                .join("")}</ul>`
            : "";
        return `${h2}\n${paras}\n${links}`;
      })
      .join("\n");
    return `<main>
          <h1>${heading}</h1>
          <p>${escapeHtmlWithEmailOff(hub.intro)}</p>
          ${sections}
          ${exploreListHtml(canonical)}
        </main>`;
  }
  return `<main>
          <h1>${heading}</h1>
          <p>${escapeHtml(description)}</p>
          <p>
            LadhaQuest helps you cook authentic African food at home with local ingredient names,
            market-aware substitutions, meal planning, and offline cook mode. Browse recipes by
            country, region, meal type, or landmark dish clusters in the food atlas.
          </p>
          <p>
            Each guide emphasizes cultural context, native dish names, and practical steps so you
            can shop, prep, and plate with confidence — whether you are cooking West African stews,
            East African breads, North African tagines, or Southern African braai classics.
          </p>
          ${exploreListHtml(canonical)}
        </main>`;
}

/** Inject crawlable body even when vite dist shipped an empty #root. */
function injectSeoMain(html, mainHtml) {
  if (/<main>[\s\S]*?<\/main>/i.test(html)) {
    return html.replace(/<main>[\s\S]*?<\/main>/i, mainHtml);
  }
  const shell = `<div id="seo-shell">\n${SEO_SHELL_HEADER}\n${mainHtml}\n</div>`;
  if (/<div id="seo-shell">/i.test(html)) {
    return html.replace(
      /<div id="seo-shell">[\s\S]*?<\/div>\s*(?=<\/div>\s*<\/body>|<script)/i,
      shell
    );
  }
  if (/<div id="root">\s*<\/div>/i.test(html)) {
    return html.replace(/<div id="root">\s*<\/div>/i, `<div id="root">${shell}</div>`);
  }
  if (/<div id="root">/i.test(html)) {
    return html.replace(
      /<div id="root">[\s\S]*?<\/div>\s*(?=<script|<\/body>)/i,
      `<div id="root">${shell}</div>\n    `
    );
  }
  return html.replace(/<\/body>/i, `${shell}\n</body>`);
}

function shellPage(html, { title, description, canonical, h1, path }) {
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(/<h1>[^<]*<\/h1>/i, `<h1>${escapeHtml(h1)}</h1>`);
  // Give hub/country/blog shells enough visible copy for non-JS crawlers (150+ words).
  out = injectSeoMain(out, hubMainHtml(path || "", { h1, description, canonical }));
  return out;
}

/** Atlas hub shell with winner clusters + FAQ for non-JS crawlers. */
function shellAtlasPage(html) {
  const clusterHtml = ATLAS_WINNER_CLUSTERS.map((c) => {
    const winnerHref = c.winner.slug.startsWith("/")
      ? c.winner.slug
      : publicRecipeHref(c.winner.slug);
    const sats = c.satellites
      .map((s) => {
        const href = s.slug.startsWith("/") ? s.slug : publicRecipeHref(s.slug);
        return `<li><a href="${href}">${escapeHtml(s.label)}</a></li>`;
      })
      .join("");
    return `<section>
      <h3>${escapeHtml(c.title)}</h3>
      <p>${escapeHtml(c.blurb)}</p>
      <p><a href="${winnerHref}"><strong>${escapeHtml(c.winner.label)}</strong></a></p>
      <ul>${sats}</ul>
    </section>`;
  }).join("");

  const faqHtml = ATLAS_FAQS.map(
    (f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`
  ).join("");

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ATLAS_FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  let out = shellPage(html, {
    title: ATLAS_SEO.title,
    description: ATLAS_SEO.description,
    canonical: `${site}/atlas`,
    h1: ATLAS_SEO.h1,
    path: "/atlas",
  });

  out = injectSeoMain(
    out,
    `<main>
          <h1>${escapeHtml(ATLAS_SEO.h1)}</h1>
          <p>${escapeHtml(ATLAS_SEO.description)}</p>
          <section aria-label="Search African dishes">
            <h2>Search dishes across the continent</h2>
            <p>Search all African dishes by name, country, or ingredient. Open the interactive atlas to filter the full catalog.</p>
            <form action="/recipes" method="get" role="search">
              <label for="atlas-dish-search">Search African dishes</label>
              <input id="atlas-dish-search" type="search" name="q" placeholder="Search all African dishes — name, country, or ingredient…" />
              <button type="submit">Search dishes</button>
            </form>
            <p><a href="/pantry">Pantry</a> · <a href="/recipes">Browse recipes</a> · <a href="/countries">Recipes by country</a></p>
          </section>
          <h2>Start with dishes that already convert</h2>
          ${clusterHtml}
          <h2>Food Atlas FAQ</h2>
          <dl>${faqHtml}</dl>
          <h2>Explore LadhaQuest</h2>
          <ul>
            <li><a href="/atlas">African food atlas</a></li>
            <li><a href="/pantry">Pantry</a></li>
            <li><a href="/cuisine-map">Cuisine map</a></li>
            <li><a href="/countries">Recipes by country</a></li>
            <li><a href="/recipe-index">Recipe index</a></li>
            <li><a href="/recipes">Browse recipes</a></li>
            <li><a href="/collections">Seasonal collections</a></li>
            <li><a href="/fuel-saving-cooking">Fuel-saving cooking</a></li>
            <li><a href="/guides">Cooking guides</a></li>
          </ul>
        </main>`
  );
  out = out.replace(
    "</head>",
    `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>\n</head>`
  );
  return out;
}

function readStaticBlog() {
  const path = resolve(root, "src/data/blogPosts.ts");
  if (!existsSync(path)) return [];
  const src = readFileSync(path, "utf8");
  const titles = [...src.matchAll(/title:\s*"([^"]+)"/g)].map((m) => m[1]);
  const slugs = [...src.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
  const excerpts = [...src.matchAll(/excerpt:\s*"([^"]+)"/g)].map((m) => m[1]);
  return slugs.map((slug, i) => ({
    slug,
    title: titles[i] || slug,
    excerpt: excerpts[i] || "",
  }));
}

const baseHtml = readFileSync(indexHtmlPath, "utf8");
let hubCount = 0;

// Homepage: patch dist/index.html so empty-root builds still ship crawlable copy.
{
  const homeHtml = shellPage(baseHtml, {
    title: "LadhaQuest | Authentic African Recipes from 54 Countries",
    description: HOME_DESCRIPTION,
    canonical: `${site}/`,
    h1: "LadhaQuest — Authentic African Recipes from 54 Countries",
    path: "/",
  });
  writeFileSync(indexHtmlPath, homeHtml);
  writeFileSync(resolve(publicDir, "index.html"), homeHtml);
  hubCount++;
}

for (const [path, title, description, h1] of hubs) {
  // Leave __LQ_CANONICAL__ for recipe-index so nginx can inject allow-listed
  // facet self-canonicals (?country=, etc.). Other hubs bake a stable URL.
  if (path === "atlas") {
    publishHtml(path, shellAtlasPage(baseHtml));
    hubCount++;
    continue;
  }
  const canonical = path === "recipe-index" ? "__LQ_CANONICAL__" : `${site}/${path}`;
  publishHtml(
    path,
    shellPage(baseHtml, {
      title,
      description,
      canonical,
      h1,
      path: `/${path}`,
    })
  );
  hubCount++;
}

for (const pillar of SEO_PILLARS) {
  const rel = pillar.path.replace(/^\//, "");
  publishHtml(
    rel,
    shellPage(baseHtml, {
      title: pillar.title,
      description: pillar.description,
      canonical: `${site}${pillar.path}`,
      h1: pillar.h1,
      path: pillar.path,
    })
  );
  hubCount++;
}

for (const guide of COMPARISON_GUIDES) {
  const rel = guide.path.replace(/^\//, "");
  publishHtml(
    rel,
    shellPage(baseHtml, {
      title: guide.title,
      description: guide.description,
      canonical: `${site}${guide.path}`,
      h1: guide.h1,
      path: guide.path,
    })
  );
  hubCount++;
}

for (const post of readStaticBlog()) {
  let title = `${post.title} | LadhaQuest`;
  if (title.length > 60) {
    title = `${String(post.title || "").slice(0, 48).trim()}… | LadhaQuest`;
  }
  const description = clipMeta(
    recipeSeoDescription({
      name: post.title,
      country: "Africa",
      summary: post.excerpt || post.title,
    })
  );
  publishHtml(
    `blog/${post.slug}`,
    shellPage(baseHtml, {
      title,
      description,
      canonical: `${site}/blog/${post.slug}`,
      h1: post.title,
    })
  );
  hubCount++;
}

let written = 0;
let countryCount = 0;
let dishCount = 0;
let dishRedirectCount = 0;
let recipesWithRatings = 0;
let recipesWithNutrition = 0;
if (!url || !key) {
  console.warn("prerender-seo: no Supabase credentials — skipping recipe and country shells");
} else {
  try {
    const [recipes, ratingsById] = await Promise.all([
      fetchAfricanRecipes(),
      fetchRatingsByRecipeId(),
    ]);
    const recipeSlugSet = new Set(
      recipes.flatMap((r) => [r.slug, canonicalRecipeSlug(r.slug)]).filter(Boolean)
    );
    const dishRecipeIndexes = buildDishRecipeIndexes(recipes);
    /** @type {Map<string, { name: string, recipes: { slug: string, name: string }[] }>} */
    const countries = new Map();
    /** @type {{ slug: string, name: string, country: string }[]} */
    const catalog = [];
    const catalogSeen = new Set();
    for (const recipe of recipes) {
      if (!recipe.slug) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      // Cookbook *-egypt-mina drafts/orphans stay off the public catalog.
      if (recipe.slug.endsWith("-egypt-mina")) continue;
      const rating = ratingsById.get(recipe.id) || null;
      if (rating) recipesWithRatings++;
      if (buildRecipeNutrition(recipe)) recipesWithNutrition++;
      publishHtml(
        `recipe/${publicSlug}`,
        injectMeta(baseHtml, { ...recipe, slug: publicSlug }, rating)
      );
      written++;
      if (!catalogSeen.has(publicSlug)) {
        catalogSeen.add(publicSlug);
        catalog.push({
          slug: publicSlug,
          name: recipe.name || publicSlug,
          country: String(recipe.country || "").trim(),
        });
      }
      const name = String(recipe.country || "").trim();
      if (!name) continue;
      const slug = countryHubSlug(name);
      if (!slug || !INDEXABLE_AFRICAN_COUNTRY_SLUGS.has(slug)) continue;
      if (!countries.has(slug)) {
        countries.set(slug, { name: countryDisplayName(slug) || name, recipes: [] });
      }
      const bucket = countries.get(slug);
      if (!bucket.recipes.some((r) => r.slug === publicSlug)) {
        bucket.recipes.push({
          slug: publicSlug,
          name: recipe.name || publicSlug,
        });
      }
    }
    for (const info of countries.values()) {
      info.recipes.sort((a, b) => a.name.localeCompare(b.name));
    }
    catalog.sort((a, b) => a.name.localeCompare(b.name));
    for (const [slug, info] of countries) {
      const name = info.name;
      const guide = getCountryGuide(name);
      const title =
        `${name} Food & Recipes | LadhaQuest`.length <= 60
          ? `${name} Food & Recipes | LadhaQuest`
          : `${name} Recipes | LadhaQuest`;
      const description = clipMeta(
        recipeSeoDescription({
          name: `${name} recipes`,
          country: name,
          summary:
            guide.intro ||
            `Explore authentic ${name} recipes on LadhaQuest — local dishes, ingredients, cultural context, and step-by-step methods from African kitchens.`,
        })
      );
      const canonical = `${site}/country/${slug}`;
      const h1 = `${name} recipes`;
      const recipeLinks = info.recipes
        .map((r) => {
          const hrefSlug = canonicalRecipeSlug(r.slug);
          return `<li><a href="/recipe/${escapeHtml(hrefSlug)}">${escapeHtml(r.name)}</a></li>`;
        })
        .join("");
      const mealList = (guide.mealStructure || [])
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("");
      const flavourLine =
        Array.isArray(guide.flavours) && guide.flavours.length
          ? `<p><strong>Signature flavours:</strong> ${escapeHtml(guide.flavours.join(", "))}.</p>`
          : "";
      const jsonLd = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: `${name} Recipes`,
        description,
        url: canonical,
        about: { "@type": "Country", name },
        isPartOf: { "@type": "WebSite", name: "LadhaQuest", url: site },
        mainEntity: {
          "@type": "ItemList",
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          numberOfItems: info.recipes.length,
          itemListElement: info.recipes.map((r, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: r.name,
            url: `${site}/recipe/${canonicalRecipeSlug(r.slug)}`,
          })),
        },
      };
      let out = shellPage(baseHtml, {
        title,
        description,
        canonical,
        h1,
        path: `/country/${slug}`,
      });
      // Country-specific body (path must not fall through to homepage hub copy).
      out = injectSeoMain(
        out,
        `<main>
          <h1>${escapeHtml(h1)}</h1>
          <p>${escapeHtml(guide.intro)}</p>
          ${flavourLine}
          <h2>How meals are structured in ${escapeHtml(name)}</h2>
          <ul>${mealList}</ul>
          <h2>Festive and ceremonial cooking</h2>
          <p>${escapeHtml(guide.festive)}</p>
          <h2>Popular ${escapeHtml(name)} dishes</h2>
          <ul>${recipeLinks || `<li><a href="/country/${escapeHtml(slug)}">Browse all ${escapeHtml(name)} recipes</a></li>`}</ul>
          <p>
            Open any recipe for local names, pantry-friendly substitutions, timings, and
            step-by-step instructions from ${escapeHtml(name)} kitchens.
          </p>
          <h2>More ways to explore ${escapeHtml(name)} cooking</h2>
          <ul>
            <li><a href="/recipe-index">Full recipe index</a></li>
            <li><a href="/countries">All African country guides</a></li>
            <li><a href="/atlas">African food atlas</a></li>
            <li><a href="/cuisine-map">Cuisine map</a></li>
            <li><a href="/collections">Seasonal collections</a></li>
            <li><a href="/blog">Food blog</a></li>
          </ul>
        </main>`
      );
      // Replace homepage WebSite JSON-LD with country CollectionPage/ItemList.
      out = out.replace(
        /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
        `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
      );
      publishHtml(`country/${slug}`, out);
      countryCount++;
    }

    const countryIndexLinks = [...INDEXABLE_AFRICAN_COUNTRY_SLUGS]
      .sort((a, b) => countryDisplayName(a).localeCompare(countryDisplayName(b)))
      .map(
        (slug) =>
          `<li><a href="/country/${escapeHtml(slug)}">${escapeHtml(countryDisplayName(slug))}</a></li>`
      )
      .join("");
    const recipeIndexLinks = catalog
      .map(
        (r) =>
          `<li><a href="/recipe/${escapeHtml(r.slug)}">${escapeHtml(r.name)}</a>${
            r.country ? ` — ${escapeHtml(r.country)}` : ""
          }</li>`
      )
      .join("");
    publishHtml(
      "countries",
      injectSeoMain(
        shellPage(baseHtml, {
          title: "Browse Recipes by Country | LadhaQuest",
          description: HUB_META["/countries"].description,
          canonical: `${site}/countries`,
          h1: "Recipes by country",
          path: "/countries",
        }),
        `<main>
          <h1>Recipes by country</h1>
          <p>Open a food guide for each of the 54 African cuisines on LadhaQuest.</p>
          <ul>${countryIndexLinks}</ul>
          ${exploreListHtml(`${site}/countries`)}
        </main>`
      )
    );
    publishHtml(
      "recipe-index",
      injectSeoMain(
        shellPage(baseHtml, {
          title: "Recipe Index by Country & Diet | LadhaQuest",
          description: HUB_META["/recipe-index"].description,
          canonical: "__LQ_CANONICAL__",
          h1: "Recipe index",
          path: "/recipe-index",
        }),
        `<main>
          <h1>Recipe index</h1>
          <p>Browse every published African recipe on LadhaQuest. Each link opens the canonical cookable recipe.</p>
          <p><a href="/countries">Browse by country</a> · <a href="/collections">Seasonal collections</a> · <a href="/blog">Food blog</a></p>
          <ul>${recipeIndexLinks}</ul>
        </main>`
      )
    );

    const blogBySlug = new Map(readStaticBlog().map((p) => [p.slug, p]));
    for (const post of await fetchPublishedBlogPosts()) {
      if (post?.slug) blogBySlug.set(post.slug, post);
    }
    const blogPosts = [...blogBySlug.values()].sort((a, b) =>
      String(a.title || a.slug).localeCompare(String(b.title || b.slug))
    );
    for (const post of blogPosts) {
      let title = `${post.title} | LadhaQuest`;
      if (title.length > 60) title = `${String(post.title || "").slice(0, 48).trim()}… | LadhaQuest`;
      publishHtml(
        `blog/${post.slug}`,
        shellPage(baseHtml, {
          title,
          description: clipMeta(
            recipeSeoDescription({
              name: post.title,
              country: "Africa",
              summary: post.excerpt || post.title,
            })
          ),
          canonical: `${site}/blog/${post.slug}`,
          h1: post.title,
          path: `/blog/${post.slug}`,
        })
      );
    }
    publishHtml(
      "blog",
      injectSeoMain(
        shellPage(baseHtml, {
          title: "African Food Blog | LadhaQuest",
          description: HUB_META["/blog"].description,
          canonical: `${site}/blog`,
          h1: "African food blog",
          path: "/blog",
        }),
        `<main>
          <h1>African food blog</h1>
          <p>Guides and cooking stories covering jollof, egusi, doro wat, and more.</p>
          <ul>${blogPosts
            .map(
              (p) =>
                `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title || p.slug)}</a></li>`
            )
            .join("")}</ul>
          ${exploreListHtml(`${site}/blog`)}
        </main>`
      )
    );

    const collectionSrc = existsSync(resolve(root, "src/data/seasonalCollections.ts"))
      ? readFileSync(resolve(root, "src/data/seasonalCollections.ts"), "utf8")
      : "";
    const collectionSlugs = [...collectionSrc.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
    const collectionTitles = [...collectionSrc.matchAll(/title:\s*"([^"]+)"/g)].map((m) => m[1]);
    publishHtml(
      "collections",
      injectSeoMain(
        shellPage(baseHtml, {
          title: "Seasonal Collections | LadhaQuest",
          description: HUB_META["/collections"].description,
          canonical: `${site}/collections`,
          h1: "Seasonal collections",
          path: "/collections",
        }),
        `<main>
          <h1>Seasonal collections</h1>
          <p>Holiday and seasonal African recipe collections for Ramadan, Eid, Christmas, and more.</p>
          <ul>${collectionSlugs
            .map(
              (slug, i) =>
                `<li><a href="/collections/${escapeHtml(slug)}">${escapeHtml(
                  collectionTitles[i] || slug
                )}</a></li>`
            )
            .join("")}</ul>
          <p><a href="/fuel-saving-cooking">Fuel-saving cooking</a></p>
          ${exploreListHtml(`${site}/collections`)}
        </main>`
      )
    );
    publishHtml(
      "guides",
      injectSeoMain(
        shellPage(baseHtml, {
          title: "African Cooking Guides | LadhaQuest",
          description:
            "Side-by-side African cooking guides: ugali vs fufu, jollof styles, and staple comparisons.",
          canonical: `${site}/guides`,
          h1: "African cooking guides",
          path: "/guides",
        }),
        `<main>
          <h1>African cooking guides</h1>
          <p>Side-by-side guides for African staples, rice dishes, and grill classics.</p>
          <ul>${COMPARISON_GUIDES.map(
            (g) => `<li><a href="${escapeHtml(g.path)}">${escapeHtml(g.h1)}</a></li>`
          ).join("")}</ul>
          ${exploreListHtml(`${site}/guides`)}
        </main>`
      )
    );
    publishHtml(
      "fuel-saving-cooking",
      injectSeoMain(
        shellPage(baseHtml, {
          title: "Fuel-Saving Cooking | LadhaQuest",
          description:
            "Low-tech and fuel-efficient African cooking: haybox, pressure, solar, and charcoal tips.",
          canonical: `${site}/fuel-saving-cooking`,
          h1: "Fuel-saving cooking",
          path: "/fuel-saving-cooking",
        }),
        `<main>
          <h1>Fuel-saving cooking</h1>
          <p>Low-tech and fuel-efficient African cooking: haybox, pressure, solar, and charcoal tips.</p>
          <p><a href="/collections">Seasonal collections</a> · <a href="/recipe-index">Recipe index</a> · <a href="/countries">Country guides</a></p>
          ${exploreListHtml(`${site}/fuel-saving-cooking`)}
        </main>`
      )
    );

    const academySrc = existsSync(resolve(root, "src/data/academyLessons.ts"))
      ? readFileSync(resolve(root, "src/data/academyLessons.ts"), "utf8")
      : "";
    const academySlugs = [...academySrc.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
    const academyTitles = [...academySrc.matchAll(/title:\s*"([^"]+)"/g)].map((m) => m[1]);
    const academySummaries = [...academySrc.matchAll(/summary:\s*"([^"]+)"/g)].map((m) => m[1]);
    for (let i = 0; i < academySlugs.length; i++) {
      const slug = academySlugs[i];
      const title = academyTitles[i] || slug;
      const summary = academySummaries[i] || title;
      publishHtml(
        `academy/${slug}`,
        injectSeoMain(
          shellPage(baseHtml, {
            title: `${title} | Academy | LadhaQuest`,
            description: summary,
            canonical: `${site}/academy/${slug}`,
            h1: title,
            path: `/academy/${slug}`,
          }),
          `<main>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(summary)}</p>
          <p><a href="/academy">Cooking Academy</a> · <a href="/recipe-index">Recipe index</a></p>
          ${exploreListHtml(`${site}/academy/${slug}`)}
        </main>`
        )
      );
    }

    const seasonalSrc = existsSync(resolve(root, "src/data/seasonalCollections.ts"))
      ? readFileSync(resolve(root, "src/data/seasonalCollections.ts"), "utf8")
      : "";
    const seasonalBlocks = [...seasonalSrc.matchAll(/slug:\s*"([^"]+)"[\s\S]*?title:\s*"([^"]+)"[\s\S]*?description:\s*"([^"]+)"[\s\S]*?recipeSlugs:\s*\[([\s\S]*?)\]/g)];
    for (const block of seasonalBlocks) {
      const slug = block[1];
      const title = block[2];
      const description = block[3];
      const recipeSlugs = [...block[4].matchAll(/"([^"]+)"/g)].map((m) => canonicalRecipeSlug(m[1]));
      const recipeLis = recipeSlugs
        .filter((s) => recipeSlugSet.has(s) || existsSync(resolve(publicDir, "recipe", s, "index.html")))
        .map((s) => `<li><a href="${escapeHtml(publicRecipeHref(s))}">${escapeHtml(s.replace(/-/g, " "))}</a></li>`)
        .join("");
      publishHtml(
        `collections/${slug}`,
        injectSeoMain(
          shellPage(baseHtml, {
            title: `${title} | Collections | LadhaQuest`,
            description: collectionSeoDescription(slug, description),
            canonical: `${site}/collections/${slug}`,
            h1: title,
            path: `/collections/${slug}`,
          }),
          `<main>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(description)}</p>
          <ul>${recipeLis}</ul>
          <p><a href="/collections">All seasonal collections</a></p>
          ${exploreListHtml(`${site}/collections/${slug}`)}
        </main>`
        )
      );
    }

    try {
      const colRes = await fetch(
        `${url}/rest/v1/collections?select=slug,title,intro,seo_title,seo_description,min_recipes,is_active&is_active=eq.true&order=slug.asc`,
        { headers: { apikey: key, Authorization: `Bearer ${key}` } }
      );
      if (colRes.ok) {
        const cols = await colRes.json();
        for (const col of cols || []) {
          if (!col?.slug) continue;
          const idsRes = await fetch(`${url}/rest/v1/rpc/collection_recipes`, {
            method: "POST",
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ p_slug: col.slug }),
          });
          const idRows = idsRes.ok ? await idsRes.json() : [];
          const recipeIds = (Array.isArray(idRows) ? idRows : []).map((r) => r.recipe_id).filter(Boolean);
          let recipeLis = "";
          if (recipeIds.length) {
            const recs = [];
            for (let i = 0; i < recipeIds.length; i += 80) {
              const chunk = recipeIds.slice(i, i + 80);
              const recRes = await fetch(
                `${url}/rest/v1/recipes?select=slug,name,status,noindex&id=in.(${chunk.join(",")})&status=eq.published`,
                { headers: { apikey: key, Authorization: `Bearer ${key}` } }
              );
              if (recRes.ok) recs.push(...(await recRes.json()));
            }
            recipeLis = recs
              .filter((r) => r?.slug && r.noindex !== true)
              .sort((a, b) => String(a.name || a.slug).localeCompare(String(b.name || b.slug)))
              .map((r) => {
                const href = publicRecipeHref(r.slug);
                return `<li><a href="${escapeHtml(href)}">${escapeHtml(r.name || r.slug)}</a></li>`;
              })
              .join("");
          }
          const title = col.seo_title || col.title || col.slug;
          const description = collectionSeoDescription(
            col.slug,
            col.seo_description || col.intro || title
          );
          publishHtml(
            `collections/${col.slug}`,
            injectSeoMain(
              shellPage(baseHtml, {
                title: `${title} | Collections | LadhaQuest`,
                description,
                canonical: `${site}/collections/${col.slug}`,
                h1: col.title || title,
                path: `/collections/${col.slug}`,
              }),
              `<main>
          <h1>${escapeHtml(col.title || title)}</h1>
          <p>${escapeHtml(description)}</p>
          <ul>${recipeLis}</ul>
          <p><a href="/collections">All collections</a> · <a href="/recipe-index">Recipe index</a></p>
          ${exploreListHtml(`${site}/collections/${col.slug}`)}
        </main>`
            )
          );
        }
      }
    } catch (err) {
      console.warn("prerender-seo: collection shells skipped", err?.message || err);
    }

    // Dish encyclopedia shells — stop Soft 404 from homepage SPA fallback.
    const dishes = await fetchDishes();
    const dishRedirectPairs = [];
    for (const dish of dishes) {
      if (!dish?.slug || String(dish.slug).length < 3) continue;
      // Exact slug, dish_id, name, or unique stem → hard redirect (nginx map + HTML).
      const resolvedSlug = resolveDishRecipeSlug(dish, dishRecipeIndexes);
      // Collapse through recipe aliases so nginx does one hop
      // (/dish/ethiopian-injera-ethiopia → /recipe/injera, not via ethiopian-injera).
      const soft404Target = SOFT404_DISH_TO_RECIPE.get(dish.slug);
      const targetPath = soft404Target
        ? soft404Target.startsWith("/")
          ? soft404Target
          : `/recipe/${soft404Target}`
        : resolvedSlug
          ? `/recipe/${canonicalRecipeSlug(resolvedSlug)}`
          : null;
      let recipeSlug = targetPath?.startsWith("/recipe/")
        ? targetPath.slice("/recipe/".length)
        : null;
      let resolvedTarget = targetPath;
      if (recipeSlug?.endsWith("-egypt-mina") && canonicalRecipeSlug(recipeSlug) === recipeSlug) {
        resolvedTarget = "/country/egypt";
        recipeSlug = null;
      }
      if (
        resolvedTarget &&
        (soft404Target ||
          resolvedTarget.startsWith("/country/") ||
          (recipeSlug && recipeSlugSet.has(recipeSlug)))
      ) {
        dishRedirectPairs.push([`/dish/${dish.slug}`, resolvedTarget]);
        for (const rootDir of [distDir, publicDir]) {
          const dir = resolve(rootDir, `dish/${dish.slug}`);
          mkdirSync(dir, { recursive: true });
          writeFileSync(resolve(dir, "index.html"), dishRedirectHtml(resolvedTarget));
        }
        dishRedirectCount++;
        continue;
      }
      // No cookable twin: never publish indexable /dish encyclopedia shells.
      // They compete with /recipe/* (GSC Soft 404 + Duplicate canonical). nginx =404.
      continue;
    }
    // Any /dish/{recipeSlug} deep link should 301 even when dishes table has no row
    // (Screaming Frog found Soft-404 SPA shells for /dish/cachupa etc.).
    const redirected = new Set(dishRedirectPairs.map(([dishPath]) => dishPath));
    for (const recipe of recipes) {
      if (!recipe?.slug || recipe.slug.endsWith("-egypt-mina")) continue;
      const dishPath = `/dish/${recipe.slug}`;
      if (redirected.has(dishPath)) continue;
      const recipeSlug = canonicalRecipeSlug(recipe.slug);
      dishRedirectPairs.push([dishPath, `/recipe/${recipeSlug}`]);
      for (const rootDir of [distDir, publicDir]) {
        const dir = resolve(rootDir, `dish/${recipe.slug}`);
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, "index.html"), dishRedirectHtml(`/recipe/${recipeSlug}`));
      }
      dishRedirectCount++;
      redirected.add(dishPath);
    }

    // Dedupe dish paths; prefer canonical recipe targets already resolved above.
    const byDish = new Map(dishRedirectPairs);
    writeDishRecipeRedirectMap([...byDish.entries()]);
  } catch (err) {
    console.warn("prerender-seo: Supabase fetch failed — shipping vite dist without recipe shells");
    console.warn(err?.cause?.message || err?.message || err);
  }
}

console.log(
  JSON.stringify(
    {
      prerenderedHubs: hubCount,
      prerenderedCountries: countryCount,
      prerenderedRecipes: written,
      recipesWithAggregateRating: recipesWithRatings,
      recipesWithNutrition,
      prerenderedDishes: dishCount,
      dishRecipeRedirects: dishRedirectCount,
      output: "dist and public HTML shells",
    },
    null,
    2
  )
);
