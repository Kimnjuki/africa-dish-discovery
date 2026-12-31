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
import { recipeSchemaPhotos } from "../src/lib/recipeSchemaPhoto.mjs";
import { BREADCRUMB_SCHEMA_ID, breadcrumbSchema, recipeBreadcrumbs } from "../src/lib/recipeBreadcrumbs.mjs";
import { buildRecipeKeywords } from "../src/lib/recipeSchemaKeywords.mjs";
import { buildRecipeNutrition } from "../src/lib/recipeSchemaNutrition.mjs";
import { resolveRecipeTimes, toIsoDuration } from "../src/lib/recipeSchemaTimes.mjs";
import { ILLUSTRATION_LABEL, isRecipeIllustration, recipePhotoCredit } from "../src/lib/recipePhotoCredits.mjs";
import { recipeImageUrl } from "../src/lib/imageUrl.mjs";
import {
  INITIAL_RECIPE_COLUMNS,
  INITIAL_RECIPE_JOINS,
  initialRecipeScript,
} from "../src/lib/initialRecipe.mjs";
import { buildRecipeVideoObject } from "../src/lib/recipeSchemaVideo.mjs";
import { getHubSeoContent } from "../src/lib/hubSeoContent.mjs";
import { SEO_PILLARS } from "../src/lib/seoPillars.mjs";
import { countryRecipePillar, countryRegionHubs } from "../src/lib/countryRecipePillars.mjs";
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
import {
  SOFT404_HARD_NOT_FOUND,
  SOFT404_PATH_REDIRECTS,
} from "../src/lib/soft404PathRedirects.mjs";
import { getCountryGuide } from "../src/data/countryGuides.mjs";
import { collectAlternateNames } from "../src/lib/localDishNames.mjs";
import {
  howToStepName,
  recipeCategoryValue,
  recipeCuisineValues,
  recipeSchemaName,
  schemaAggregateRating,
} from "../src/lib/recipeSchemaPolicy.mjs";
import { HUB_META, HOME_DESCRIPTION } from "../src/lib/hubMeta.mjs";
import { collectionSeoDescription, collectionSeoTitle } from "../src/lib/collectionSeo.mjs";
import { RELATED_LINKS_HEADING, lessonNeighbours, moreBlogPosts, relatedLinks } from "../src/lib/relatedLinks.mjs";
import { ARTICLE_SCHEMA_ID, articleSchema, blogSchema } from "../src/lib/articleSchema.mjs";
import { loadTs } from "./lib-load-ts.mjs";
import { COLLECTION_LINKS, moreCollections } from "../src/lib/collectionLinks.mjs";
import { nextInRotation, seoTitle } from "../src/lib/seoTitle.mjs";
import { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";
import { ARTICLE_PILLARS, schemaDates } from "../src/lib/contentDates.mjs";
import { readLedger } from "./lib-content-dates.mjs";
import { NOT_FOUND_DESCRIPTION, NOT_FOUND_LINKS, NOT_FOUND_TITLE } from "../src/lib/notFoundLinks.mjs";
import { publishGateBlocks } from "../src/lib/publishGate.mjs";
import { isIndexHeld } from "../src/lib/indexHolds.mjs";
import { CULTURAL_NOTE_SAFETY, culturalNoteMeta, isCulturalNote } from "../src/lib/culturalNotePages.mjs";
import { RECIPE_DESC_MAX, clipSeoDescription, recipeSeoDescription } from "../src/lib/seoDescription.mjs";

/** Soft-404 / encyclopedia dish paths that must never ship as indexable 200 shells. */
const SOFT404_DISH_TO_RECIPE = new Map(
  SOFT404_PATH_REDIRECTS.filter(([from]) => from.startsWith("/dish/")).map(([from, to]) => [
    from.slice("/dish/".length),
    to,
  ])
);
const HARD_NOT_FOUND_RECIPE_SLUGS = new Set(
  SOFT404_HARD_NOT_FOUND.filter((p) => p.startsWith("/recipe/")).map((p) =>
    p.slice("/recipe/".length).replace(/\/$/, "")
  )
);
/** Known dates. scripts/apply-content-dates.mjs has the final say once every shell is finished. */
const LEDGER = readLedger();
const modifiedOn = (path) => (LEDGER[path]?.dateModified ? { dateModified: LEDGER[path].dateModified } : {});
/** @type {Map<string, { href: string, label: string }[]>} */
const pillarFeaturedRecipeLinks = new Map();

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

  // Prefer the stored cook line. Parser placeholders such as "1 piece Onion"
  // hide quantities that already live on display/raw_text.
  const display = String(item.display || item.display_text || item.raw_text || "").trim();
  if (display) return display;

  // Ingredient shapes: { item|name|ingredient, quantity|amount, unit }
  const qty = item.quantity ?? item.amount;
  const unit = item.unit ? ` ${item.unit}` : "";
  const name = String(item.name || item.ingredient || item.item || "").trim();
  if (qty != null && String(qty).trim() && name) {
    const unitNorm = String(item.unit || "").trim().toLowerCase();
    const qtyNorm = String(qty).trim();
    if ((unitNorm === "piece" || unitNorm === "pieces" || unitNorm === "unit") && (qtyNorm === "1" || qtyNorm === "1.0")) {
      return name;
    }
    return `${qtyNorm}${unit} ${name}`.trim();
  }
  return name;
}

function formatCookMinutes(mins) {
  const n = Number(mins);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n >= 1440) {
    const days = n / 1440;
    const label = Number.isInteger(days) ? String(days) : days.toFixed(1).replace(/\.0$/, "");
    return `${label} day${days === 1 ? "" : "s"}`;
  }
  if (n >= 90) {
    const hours = n / 60;
    const label = Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, "");
    return `${label} hour${hours === 1 ? "" : "s"}`;
  }
  return `${n} min`;
}

function stripKeywords(html) {
  return html.replace(/\s*<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i, "");
}

function countryPageKeywords(name) {
  const label = String(name || "").toLowerCase().trim();
  const key = label.replace(/[^a-z0-9]+/g, " ").trim();
  if (!key) return "african recipes, african diaspora recipes";
  return [
    `${key} recipes`,
    `${key} food`,
    "african recipes",
    "african diaspora recipes",
    `${key} cuisine`,
    `traditional ${key} recipes`,
  ].join(", ");
}

/** Links to neighbouring pages of the same kind. */
function moreLinksHtml(heading, links) {
  if (!links.length) return "";
  return `<h2>${escapeHtml(heading)}</h2>
          <ul>${links.map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`).join("")}</ul>`;
}

function relatedLinksHtml(path) {
  return moreLinksHtml(RELATED_LINKS_HEADING, relatedLinks(path));
}

function injectJsonLd(html, data, id = "") {
  return html.replace(
    "</head>",
    () => `<script type="application/ld+json"${id ? ` id="${id}"` : ""}>${JSON.stringify(data)}</script>\n</head>`
  );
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

/**
 * Every published recipe, including noindex ones. A noindex recipe still needs a shell
 * (nginx 404s /recipe/* without one); it is kept off hubs, related links and sitemaps instead.
 */
async function fetchAfricanRecipes() {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    const res = await fetch(
      // Native/local names live on dishes — embed so prerender titles + schema get alternateName.
      `${url}/rest/v1/recipes?select=${INITIAL_RECIPE_COLUMNS.join(",")},${INITIAL_RECIPE_JOINS}&or=(is_african.eq.true,continent.eq.Africa,noindex.eq.true)&slug=not.is.null&status=eq.published&order=slug.asc&offset=${from}&limit=${pageSize}`,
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
  // A renamed recipe's old row must not overwrite the page at the new address.
  const slugs = new Set(rows.map((r) => r.slug));
  return rows.filter((r) => canonicalRecipeSlug(r.slug) === r.slug || !slugs.has(canonicalRecipeSlug(r.slug)));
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
      `${url}/rest/v1/blog_posts?select=slug,title,excerpt,content,published_at,updated_at,image_url,author_name&is_published=eq.true&slug=not.is.null&order=slug.asc&offset=${from}&limit=${pageSize}`,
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
  return clipSeoDescription(stripHtml(text), max);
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

/** Cultural description only: noindex, no method, no Recipe markup, no ad script. */
function culturalNoteShell(html, recipe) {
  const { title, description } = culturalNoteMeta(recipe);
  const path = `/recipe/${recipe.slug}`;
  const hub = countryHubSlug(recipe.country);
  const credit = recipePhotoCredit(recipe);
  const sources = (Array.isArray(recipe.history_sources) ? recipe.history_sources : []).filter(
    (s) => s?.title && isHttpUrl(s.url)
  );
  let out = shellPage(html, { title, description, canonical: toCanonicalUrl(path), h1: recipe.name, path });
  out = out.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="noindex, follow" />`);
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");
  out = out.replace(/\s*(<!--[^>]*AdSense[^>]*-->\s*)?<script[^>]*adsbygoogle\.js[^>]*><\/script>/i, "");
  out = injectSeoMain(
    out,
    `<main>
          <article data-lq-cultural-note>
            <h1>${escapeHtml(recipe.name)}</h1>
            <p>${escapeHtml(description)}</p>
            <p><strong>Country:</strong> ${escapeHtml(recipe.country || "Africa")}</p>
            <h2>Safety</h2><p>${escapeHtml(recipe.safety_notes || CULTURAL_NOTE_SAFETY)}</p>
            ${recipe.history ? `<h2>Cultural context</h2><p>${escapeHtml(stripHtml(recipe.history))}</p>` : ""}
            ${sources.length ? `<h2>Sources</h2><ul>${sources.map((s) => `<li><a href="${escapeHtml(s.url)}" rel="nofollow">${escapeHtml(s.title)}</a>${s.publisher ? `, ${escapeHtml(s.publisher)}` : ""}</li>`).join("")}</ul>` : ""}
            ${credit ? `<p>Photo: <a href="${escapeHtml(credit.source)}">${escapeHtml(credit.author)}</a>, <a href="${escapeHtml(credit.licenseUrl)}">${escapeHtml(credit.license)}</a>, via ${escapeHtml(credit.via)} (resized)</p>` : ""}
            ${hub ? `<p><a href="/country/${escapeHtml(hub)}">Browse ${escapeHtml(recipe.country)} recipes</a></p>` : ""}
          </article>
        </main>`
  );
  const row = { ...recipe, ingredients: [], steps: [], noindex: true };
  return out.replace(/<\/body>/i, () => `${initialRecipeScript(row)}\n  </body>`);
}

/** Hero picture with its credit. Same URL and size as the app requests, so it loads once. */
function heroHtml(recipe, credit) {
  const src = recipeImageUrl(recipe.image_url);
  if (!src || src.endsWith("/placeholder.svg")) return "";
  const drawn = isRecipeIllustration(recipe);
  const caption = credit
    ? `Photo: <a href="${escapeHtml(credit.source)}">${escapeHtml(credit.author)}</a>, <a href="${escapeHtml(credit.licenseUrl)}">${escapeHtml(credit.license)}</a>, via ${escapeHtml(credit.via)} (resized)`
    : drawn ? escapeHtml(ILLUSTRATION_LABEL) : "";
  return `<figure><img src="${escapeHtml(src)}" width="1200" height="900" alt="${escapeHtml(drawn ? `Illustration of ${recipe.name}` : recipe.name)}" loading="eager" fetchpriority="high" />${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
}

function injectMeta(html, recipeRaw, rating = null, relatedRecipes = []) {
  if (isCulturalNote(recipeRaw)) return culturalNoteShell(html, recipeRaw);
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
    recipe,
  });
  const title = clipMeta(seo.title, 60);
  const description = clipMeta(seo.description, RECIPE_DESC_MAX);
  // Always self-canonical the ASCII/alias winner — never bake loser slugs into shells
  // (GSC: "Duplicate, Google chose different canonical than user").
  const publicSlug = canonicalRecipeSlug(recipe.slug);
  const canonical = toCanonicalUrl(`/recipe/${publicSlug}`);
  const images = recipeSchemaPhotos({ slug: publicSlug, image_url: recipe.image_url }, site);
  // Link previews may still use whatever picture the page shows.
  const image = recipeSchemaImageList(recipe.image_url, site)[0] || toAbsoluteImageUrl(null, site);
  const crumbs = recipeBreadcrumbs(recipe.country, recipe.name);
  const ingredients = asList(recipe.ingredients).slice(0, 40);
  const steps = asList(recipe.steps).slice(0, 30);
  const times = resolveRecipeTimes(recipe);
  const prepTime = toIsoDuration(times.prep);
  const cookTime = toIsoDuration(times.cook, { allowZero: times.cookIsZero });
  const totalTime = toIsoDuration(times.total);
  const alternateName = collectAlternateNames(recipe);
  const photoCredit = recipePhotoCredit(recipe);
  const dates = LEDGER[`/recipe/${publicSlug}`] || { datePublished: recipe.created_at, dateModified: recipeModifiedDate(recipe) };

  const schema = {
    "@context": "https://schema.org/",
    "@type": "Recipe",
    name: recipeSchemaName(recipe.name, publicSlug),
    description,
    ...(images.length ? { image: images } : {}),
    recipeCuisine: recipeCuisineValues(recipe),
    recipeCategory: recipeCategoryValue(recipe.category),
    ...(recipe.servings ? { recipeYield: `${recipe.servings} servings` } : {}),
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
      ...(images.length ? { image: images[0] } : {}),
    })),
    keywords: buildRecipeKeywords(recipe),
    author: { "@type": "Organization", name: "LadhaQuest", url: site },
    publisher: { "@type": "Organization", name: "LadhaQuest", url: site },
    url: canonical,
    mainEntityOfPage: canonical,
    isAccessibleForFree: true,
    ...schemaDates(dates),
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
    thumbnailFallback: images[0],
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
    ${heroHtml(recipe, photoCredit)}
    <p><strong>Country:</strong> ${escapeHtml(recipe.country || "Africa")}${
      recipe.category ? ` · <strong>Category:</strong> ${escapeHtml(recipe.category)}` : ""
    }</p>
    ${
      times.prep || times.cook
        ? `<p><strong>Time:</strong> ${
            times.prep ? `${escapeHtml(formatCookMinutes(times.prep))} prep` : ""
          }${times.prep && times.cook ? " · " : ""}${
            times.cook != null ? `${escapeHtml(formatCookMinutes(times.cook))} cook` : ""
          }${recipe.servings ? ` · ${escapeHtml(String(recipe.servings))} servings` : ""}</p>`
        : ""
    }
    ${
      recipe.brief_description && recipe.brief_description !== description
        ? `<p>${escapeHtml(recipe.brief_description)}</p>`
        : ""
    }
    ${
      recipe.history
        ? `<h2>Cultural context</h2><p>${escapeHtml(stripHtml(recipe.history))}</p>`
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
    ${
      recipe.safety_notes
        ? `<h2>Kitchen notes</h2><p>${escapeHtml(stripHtml(recipe.safety_notes))}</p>`
        : ""
    }
    ${faqBlock}
    ${linkBlock}
    ${relatedLinksHtml(`/recipe/${publicSlug}`)}
    <h2>Keep cooking</h2>
    <ul>
      ${
        countryHubSlug(recipe.country)
          ? `<li><a href="/country/${escapeHtml(countryHubSlug(recipe.country))}">${escapeHtml(
              recipe.country || "African"
            )} recipes</a></li>`
          : ""
      }
      <li><a href="/recipe-index">Full recipe index</a></li>
      <li><a href="/collections">Recipe collections</a></li>
      <li><a href="/academy">Cooking Academy</a></li>
      ${relatedRecipes
        .slice(0, 6)
        .map(
          (r) =>
            `<li><a href="/recipe/${escapeHtml(r.slug)}">${escapeHtml(r.name)}</a></li>`
        )
        .join("")}
    </ul>
    ${dishLink}
    <p><a href="${canonical}">View full interactive recipe on LadhaQuest</a></p>
  `;

  const recipeMain = `<main>
          <nav aria-label="Breadcrumb"><ol>${crumbs.map((c) => (c.href ? `<li><a href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a></li>` : `<li aria-current="page">${escapeHtml(c.label)}</li>`)).join("")}</ol></nav>
          <article itemscope itemtype="https://schema.org/Recipe">
            ${articleBody}
          </article>
        </main>`;

  let out = stripKeywords(html);
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    recipe.noindex === true
      ? `<meta name="robots" content="noindex, follow" />`
      : `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`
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
    `<script type="application/ld+json" id="${BREADCRUMB_SCHEMA_ID}">${JSON.stringify(breadcrumbSchema(crumbs, `/recipe/${publicSlug}`))}</script>`,
    `<script type="application/ld+json" id="article-schema">${JSON.stringify(
      articleSchema({
        headline: title,
        description,
        url: canonical,
        image: images.length ? images : undefined,
        published: dates.datePublished,
        modified: dates.dateModified,
        section: recipe.country ? `${recipe.country} recipes` : "Recipes",
        keywords: buildRecipeKeywords(recipe),
      })
    )}</script>`,
    faqSchema
      ? `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  out = out.replace("</head>", `${schemaScripts}\n</head>`);

  const heroUrl = recipeImageUrl(recipe.image_url);
  if (heroUrl) {
    out = out.replace(
      "</title>",
      () => `</title>\n    <link rel="preload" as="image" href="${escapeHtml(heroUrl)}" fetchpriority="high" />`
    );
  }

  // Always replace homepage hub <main> with the recipe article (visible to Googlebot).
  out = injectSeoMain(out, recipeMain);
  // The app renders from this at once instead of re-fetching the recipe behind a skeleton.
  out = out.replace(/<\/body>/i, () => `${initialRecipeScript(recipeRaw, rating)}\n  </body>`);

  return out;
}

function sleepMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function writeFileRetry(file, contents) {
  mkdirSync(dirname(file), { recursive: true });
  let lastErr;
  for (let i = 0; i < 8; i++) {
    try {
      writeFileSync(file, contents);
      return;
    } catch (err) {
      lastErr = err;
      sleepMs(80 * (i + 1));
    }
  }
  throw lastErr;
}

function publishHtml(urlPath, html) {
  const rel = urlPath.replace(/^\/+|\/+$/g, "");
  if (!rel || rel.includes("..")) return;
  for (const rootDir of [distDir, publicDir]) {
    const dir = resolve(rootDir, rel);
    mkdirSync(dir, { recursive: true });
    writeFileRetry(resolve(dir, "index.html"), html);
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
              <li><a href="/east-african-recipes">East African recipes</a></li>
              <li><a href="/central-african-recipes">Central African recipes</a></li>
              <li><a href="/sahel-recipes">Sahel recipes</a></li>
              <li><a href="/north-african-recipes">North African recipes</a></li>
              <li><a href="/african-breakfast-recipes">African breakfast recipes</a></li>
              <li><a href="/african-street-food">African street food</a></li>
              <li><a href="/african-drinks">African drinks</a></li>
              <li><a href="/academy">Cooking Academy</a></li>
              <li><a href="/cooking-companion">Cooking companion</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
              <li><a href="/corrections">Corrections</a></li>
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
            <li><a href="/east-african-recipes">East African recipes</a></li>
            <li><a href="/sahel-recipes">Sahel recipes</a></li>
            <li><a href="/african-street-food">African street food</a></li>
            <li><a href="/academy">Cooking Academy</a></li>
            <li><a href="/cooking-companion">Cooking companion</a></li>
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

function featuredRecipeLinksForPillar(pillar, catalog, countries) {
  const bySlug = new Map();
  for (const rec of catalog) {
    bySlug.set(rec.slug, rec);
    bySlug.set(canonicalRecipeSlug(rec.slug), rec);
  }
  const links = [];
  const seen = new Set();
  const add = (slug, name) => {
    const publicSlug = canonicalRecipeSlug(slug);
    if (!publicSlug || seen.has(publicSlug) || HARD_NOT_FOUND_RECIPE_SLUGS.has(publicSlug)) return;
    seen.add(publicSlug);
    links.push({ href: `/recipe/${publicSlug}`, label: name || publicSlug });
  };
  for (const slug of pillar.featuredSlugs || []) {
    const rec = bySlug.get(slug) || bySlug.get(canonicalRecipeSlug(slug));
    if (rec) add(rec.slug, rec.name);
  }
  if (links.length < 8) {
    const countryKeys = [
      ...(pillar.countrySlug ? [pillar.countrySlug] : []),
      ...(pillar.countrySlugs || []),
    ];
    for (const countryKey of countryKeys) {
      const bucket = countries.get(countryKey);
      for (const rec of bucket?.recipes || []) {
        add(rec.slug, rec.name);
        if (links.length >= 12) return links;
      }
    }
  }
  return links;
}

function countryExploreHubLinks(countrySlug) {
  const links = [];
  const seen = new Set();
  const add = (href, label) => {
    const canonical = canonicalizeInternalHref(href) || href;
    if (!canonical || seen.has(canonical)) return;
    seen.add(canonical);
    links.push({ href: canonical, label });
  };
  const pillar = countryRecipePillar(countrySlug);
  if (pillar) add(pillar.path, pillar.label);
  for (const hub of countryRegionHubs(countrySlug)) add(hub.path, hub.label);
  return links;
}

function richGuideMain({ h1, intro, directAnswer, sections, faqs, links, canonical, table, recipeLinks, path }) {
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
  const recipeHtml =
    recipeLinks && recipeLinks.length
      ? `<h2>Featured recipes</h2><ul>${recipeLinks
          .map((l) => `<li><a href="${escapeHtml(canonicalizeInternalHref(l.href))}">${escapeHtml(l.label)}</a></li>`)
          .join("")}</ul>`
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
          ${recipeHtml}
          ${linkHtml}
          ${relatedLinksHtml(path)}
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
      recipeLinks: pillarFeaturedRecipeLinks.get(key) || [],
      canonical,
      path: key,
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
  let out = html;
  if (/<div id="seo-shell">/i.test(out) && /<header>[\s\S]*?<\/header>/i.test(out)) {
    out = out.replace(/<header>[\s\S]*?<\/header>/i, SEO_SHELL_HEADER);
  }
  if (/<main>[\s\S]*?<\/main>/i.test(out)) {
    return out.replace(/<main>[\s\S]*?<\/main>/i, mainHtml);
  }
  const shell = `<div id="seo-shell">\n${SEO_SHELL_HEADER}\n${mainHtml}\n</div>`;
  if (/<div id="seo-shell">/i.test(out)) {
    return out.replace(
      /<div id="seo-shell">[\s\S]*?<\/div>\s*(?=<\/div>\s*<\/body>|<script)/i,
      shell
    );
  }
  if (/<div id="root">\s*<\/div>/i.test(out)) {
    return out.replace(/<div id="root">\s*<\/div>/i, `<div id="root">${shell}</div>`);
  }
  if (/<div id="root">/i.test(out)) {
    return out.replace(
      /<div id="root">[\s\S]*?<\/div>\s*(?=<script|<\/body>)/i,
      `<div id="root">${shell}</div>\n    `
    );
  }
  return out.replace(/<\/body>/i, `${shell}\n</body>`);
}

function shellPage(html, { title, description, canonical, h1, path, article = false }) {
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
  if (path && path !== "/") {
    out = stripKeywords(out);
    out = injectJsonLd(out, {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: h1,
      description,
      url: canonical,
      ...modifiedOn(path),
      isPartOf: { "@type": "WebSite", name: "LadhaQuest", url: site },
    });
    if (article) out = injectJsonLd(out, articleSchema({ headline: h1, description, url: canonical, published: LEDGER[path]?.datePublished, modified: LEDGER[path]?.dateModified }), ARTICLE_SCHEMA_ID);
  }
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

function markdownishToHtml(text) {
  return String(text || "")
    .split(/\n{2,}/)
    .map((block) => {
      const t = block.trim();
      if (!t) return "";
      if (t.startsWith("## ")) return `<h2>${escapeHtml(t.slice(3))}</h2>`;
      const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length && lines.every((l) => l.startsWith("- "))) {
        return `<ul>${lines.map((l) => `<li>${escapeHtml(l.slice(2))}</li>`).join("")}</ul>`;
      }
      if (lines.length && lines.every((l) => /^\d+\.\s/.test(l))) {
        return `<ol>${lines
          .map((l) => `<li>${escapeHtml(l.replace(/^\d+\.\s/, ""))}</li>`)
          .join("")}</ol>`;
      }
      return `<p>${escapeHtml(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`;
    })
    .join("\n");
}

const { blogPosts: STATIC_BLOG_POSTS } = await loadTs("src/data/blogPosts.ts");
const { ACADEMY_LESSONS } = await loadTs("src/data/academyLessons.ts");
const { SEASONAL_COLLECTIONS } = await loadTs("src/data/seasonalCollections.ts");

function readStaticBlog() {
  return STATIC_BLOG_POSTS.map((post) => ({
    slug: post.slug,
    title: post.title,
    seoTitle: post.seoTitle,
    excerpt: post.excerpt || "",
    content: post.content || post.excerpt || "",
    publishedAt: post.publishedAt || "",
    updatedAt: post.publishedAt || "",
    author: post.author || "LadhaQuest Team",
    image: post.image,
    category: post.category,
    tags: post.tags,
  }));
}

function readAcademyLessons() {
  return ACADEMY_LESSONS.map((l) => ({ slug: l.slug, title: l.title, seoTitle: l.seoTitle, summary: l.summary || l.title, body: l.body, related: l.relatedPaths }));
}

function publishBlogPost(post, morePosts = []) {
  const title = seoTitle(post.title, post.seoTitle);
  const description = clipMeta(post.excerpt || post.title);
  const canonical = `${site}/blog/${post.slug}`;
  const published = String(post.publishedAt || post.published_at || "").slice(0, 10);
  const modified = String(post.updatedAt || post.updated_at || published).slice(0, 10);
  const bodyHtml = markdownishToHtml(post.content || post.excerpt || post.title);
  let html = shellPage(baseHtml, {
    title,
    description,
    canonical,
    h1: post.title,
    path: `/blog/${post.slug}`,
  });
  html = injectSeoMain(
    html,
    `<main>
          <article>
            <h1>${escapeHtml(post.title)}</h1>
            <p>${escapeHtml(post.excerpt || description)}</p>
            <p>${published ? `<strong>Published:</strong> ${escapeHtml(published)} · ` : ""}<a href="/blog">African food blog</a></p>
            ${bodyHtml}
            ${relatedLinksHtml(`/blog/${post.slug}`)}
            <p><a href="/recipe-index">Browse recipes</a> · <a href="/countries">Country food guides</a></p>
            ${moreLinksHtml("More from the blog", morePosts.map((p) => ({ href: `/blog/${p.slug}`, label: p.title || p.slug })))}
          </article>
        </main>`
  );
  html = html.replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="article" />`);
  html = injectJsonLd(
    html,
    blogSchema({ ...post, image: post.image_url || post.image, author: post.author_name || post.author }, { datePublished: published, dateModified: modified }),
    ARTICLE_SCHEMA_ID
  );
  publishHtml(`blog/${post.slug}`, html);
}

function noindexShell(html) {
  return html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="noindex, follow" />`);
}

function publishSupportingShells() {
  const blogPosts = readStaticBlog().sort((a, b) =>
    String(a.title || a.slug).localeCompare(String(b.title || b.slug))
  );
  blogPosts.forEach((post) => publishBlogPost(post, moreBlogPosts(blogPosts, post.slug)));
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
          <p>${escapeHtml(HUB_META["/blog"].description)}</p>
          <ul>${blogPosts
            .map((p) => `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title || p.slug)}</a></li>`)
            .join("")}</ul>
          ${exploreListHtml(`${site}/blog`)}
        </main>`
    )
  );

  const lessons = readAcademyLessons();
  publishHtml(
    "academy",
    injectSeoMain(
      shellPage(baseHtml, {
        title: HUB_META["/academy"].title,
        description: HUB_META["/academy"].description,
        canonical: `${site}/academy`,
        h1: HUB_META["/academy"].h1,
        path: "/academy",
      }),
      `<main>
          <h1>Cooking Academy</h1>
          <p>${escapeHtml(HUB_META["/academy"].description)}</p>
          <ul>${lessons
            .map((l) => `<li><a href="/academy/${escapeHtml(l.slug)}">${escapeHtml(l.title)}</a></li>`)
            .join("")}</ul>
          ${exploreListHtml(`${site}/academy`)}
        </main>`
    )
  );
  for (const lesson of lessons) {
    const related = (lesson.related || [])
      .map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
      .join("");
    let html = shellPage(baseHtml, {
      title: seoTitle(lesson.title, lesson.seoTitle),
      description: clipMeta(lesson.summary),
      canonical: `${site}/academy/${lesson.slug}`,
      h1: lesson.title,
      path: `/academy/${lesson.slug}`,
      article: true,
    });
    html = injectSeoMain(
      html,
      `<main>
          <article>
            <h1>${escapeHtml(lesson.title)}</h1>
            <p>${escapeHtml(lesson.summary)}</p>
            ${lesson.body.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
            <h2>Related guides</h2>
            <ul>
              <li><a href="/academy">Cooking Academy</a></li>
              ${related}
            </ul>
            ${relatedLinksHtml(`/academy/${lesson.slug}`)}
            ${moreLinksHtml("More lessons", lessonNeighbours(lesson.slug))}
          </article>
        </main>`
    );
    html = injectJsonLd(html, {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: lesson.title,
      description: lesson.summary,
      ...schemaDates(LEDGER[`/academy/${lesson.slug}`]),
      url: `${site}/academy/${lesson.slug}`,
    });
    publishHtml(`academy/${lesson.slug}`, html);
  }

  publishHtml(
    "collections",
    injectSeoMain(
      shellPage(baseHtml, {
        title: HUB_META["/collections"].title,
        description: HUB_META["/collections"].description,
        canonical: `${site}/collections`,
        h1: HUB_META["/collections"].h1,
        path: "/collections",
      }),
      `<main>
          <h1>${escapeHtml(HUB_META["/collections"].h1)}</h1>
          <p>${escapeHtml(HUB_META["/collections"].description)}</p>
          <ul>${COLLECTION_LINKS
            .map((c) => `<li><a href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a></li>`)
            .join("")}</ul>
          <p><a href="/fuel-saving-cooking">Fuel-saving cooking</a></p>
          ${exploreListHtml(`${site}/collections`)}
        </main>`
    )
  );

  let passport = shellPage(baseHtml, {
    title: "Passport | LadhaQuest",
    description: "Your LadhaQuest cooking passport is a signed-in progress page and is not indexed.",
    canonical: `${site}/passport`,
    h1: "Cooking passport",
    path: "/passport",
  });
  passport = passport.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="noindex, follow" />`
  );
  passport = injectSeoMain(
    passport,
    `<main>
          <h1>Cooking passport</h1>
          <p>This signed-in progress page is not part of the public recipe catalog.</p>
          <p><a href="/">Back to LadhaQuest</a></p>
        </main>`
  );
  publishHtml("passport", passport);

  publishHtml(
    "pantry",
    injectSeoMain(
      noindexShell(
        shellPage(baseHtml, {
          title: "Pantry Matcher | Cook From What You Have | LadhaQuest",
          description: "Add the African ingredients you have and instantly match recipes you can cook now — free to try, no sign-in required. Smart substitutions for diaspora kitchens.",
          canonical: `${site}/pantry`,
          h1: "Cook from your pantry",
          path: "/pantry",
        })
      ).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, ""),
      `<main>
          <h1>Cook from your pantry</h1>
          <p>List the African ingredients you have and match recipes you can make now. Free to try — sign in later to sync across devices.</p>
          <p><a href="/recipes">Browse recipes</a> · <a href="/auth">Sign in</a> · <a href="/">Home</a></p>
        </main>`
    )
  );

  // Served by nginx with status 404 for every unknown URL.
  let notFound = shellPage(baseHtml, {
    title: NOT_FOUND_TITLE,
    description: NOT_FOUND_DESCRIPTION,
    canonical: `${site}/404.html`,
    h1: "Page not found",
    path: "/404.html",
  });
  notFound = notFound
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="noindex, follow" />`)
    .replace(/\s*<link\s+rel="canonical"[^>]*>/i, "")
    .replace(/\s*<meta\s+property="og:url"[^>]*>/i, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");
  notFound = injectSeoMain(
    notFound,
    `<main>
          <h1>Page not found</h1>
          <p>That page does not exist. Try browsing recipes or return home.</p>
          <ul>${NOT_FOUND_LINKS.map((l) => `<li><a href="${l.href}">${escapeHtml(l.label)}</a></li>`).join("")}</ul>
        </main>`
  );
  for (const rootDir of [distDir, publicDir]) writeFileRetry(resolve(rootDir, "404.html"), notFound);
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
  writeFileRetry(indexHtmlPath, homeHtml);
  writeFileRetry(resolve(publicDir, "index.html"), homeHtml);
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
  const shell = shellPage(baseHtml, { title, description, canonical, h1, path: `/${path}` });
  // /install is an app utility: the app and nginx already keep it out of search.
  publishHtml(path, path === "install" ? noindexShell(shell) : shell);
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
      article: ARTICLE_PILLARS.has(pillar.path),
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
      article: true,
    })
  );
  hubCount++;
}

publishSupportingShells();
hubCount += 1 + readStaticBlog().length + readAcademyLessons().length;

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
    const gateBlocked = new Set();
    for (const recipe of recipes) {
      const held = canonicalRecipeSlug(recipe.slug);
      if (!publishGateBlocks(held) && !isIndexHeld(held)) continue;
      recipe.noindex = true;
      gateBlocked.add(recipe.slug);
    }
    const recipeSlugSet = new Set(
      recipes
        .flatMap((r) => [r.slug, canonicalRecipeSlug(r.slug)])
        .filter((slug) => slug && !HARD_NOT_FOUND_RECIPE_SLUGS.has(slug))
    );
    const dishRecipeIndexes = buildDishRecipeIndexes(recipes);
    /** @type {Map<string, { name: string, recipes: { slug: string, name: string }[] }>} */
    const countries = new Map();
    /** @type {{ slug: string, name: string, country: string }[]} */
    const catalog = [];
    const catalogSeen = new Set();
    for (const recipe of recipes) {
      if (!recipe.slug || recipe.noindex === true || isCulturalNote(recipe)) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      // Cookbook *-egypt-mina drafts/orphans stay off the public catalog.
      if (recipe.slug.endsWith("-egypt-mina")) continue;
      if (HARD_NOT_FOUND_RECIPE_SLUGS.has(publicSlug) || HARD_NOT_FOUND_RECIPE_SLUGS.has(recipe.slug)) {
        continue;
      }
      const rights = String(recipe.content_rights_status || "").toLowerCase();
      if (rights === "quarantined" || rights === "needs_review") continue;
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
    /** Same-country recipes by name, so each page links on to the next ones instead of always the same six. */
    const byCountry = new Map();
    for (const r of catalog) {
      const countryKey = r.country.toLowerCase();
      byCountry.set(countryKey, [...(byCountry.get(countryKey) || []), r]);
    }
    for (const list of byCountry.values()) list.sort((a, b) => a.name.localeCompare(b.name));
    for (const recipe of recipes) {
      if (!recipe.slug) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      if (recipe.slug.endsWith("-egypt-mina")) continue;
      if (HARD_NOT_FOUND_RECIPE_SLUGS.has(publicSlug) || HARD_NOT_FOUND_RECIPE_SLUGS.has(recipe.slug)) {
        continue;
      }
      const rights = String(recipe.content_rights_status || "").toLowerCase();
      if (rights === "quarantined" || rights === "needs_review") continue;
      const rating = ratingsById.get(recipe.id) || null;
      if (rating) recipesWithRatings++;
      if (buildRecipeNutrition(recipe)) recipesWithNutrition++;
      const neighbours = byCountry.get(String(recipe.country || "").trim().toLowerCase()) || [];
      const related = nextInRotation(neighbours, neighbours.findIndex((r) => r.slug === publicSlug), 6);
      publishHtml(
        `recipe/${publicSlug}`,
        injectMeta(baseHtml, { ...recipe, slug: publicSlug }, rating, related)
      );
      written++;
    }
    for (const info of countries.values()) {
      info.recipes.sort((a, b) => a.name.localeCompare(b.name));
    }
    catalog.sort((a, b) => a.name.localeCompare(b.name));
    for (const pillar of SEO_PILLARS) {
      pillarFeaturedRecipeLinks.set(pillar.path, featuredRecipeLinksForPillar(pillar, catalog, countries));
      const rel = pillar.path.replace(/^\//, "");
      publishHtml(
        rel,
        shellPage(baseHtml, {
          title: pillar.title,
          description: pillar.description,
          canonical: `${site}${pillar.path}`,
          h1: pillar.h1,
          path: pillar.path,
          article: ARTICLE_PILLARS.has(pillar.path),
        })
      );
    }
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
        keywords: countryPageKeywords(name),
        url: canonical,
        about: { "@type": "Country", name },
        ...modifiedOn(`/country/${slug}`),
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
      let out = stripKeywords(
        shellPage(baseHtml, {
          title,
          description,
          canonical,
          h1,
          path: `/country/${slug}`,
        })
      );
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
            ${countryExploreHubLinks(slug)
              .map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
              .join("\n            ")}
            <li><a href="/recipe-index">Full recipe index</a></li>
            <li><a href="/countries">All African country guides</a></li>
            <li><a href="/atlas">African food atlas</a></li>
            <li><a href="/cuisine-map">Cuisine map</a></li>
            <li><a href="/collections">Seasonal collections</a></li>
            <li><a href="/blog">Food blog</a></li>
          </ul>
          ${relatedLinksHtml(`/country/${slug}`)}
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
          ${relatedLinksHtml("/countries")}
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
          ${relatedLinksHtml("/recipe-index")}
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
      publishBlogPost({
        ...post,
        content: post.content || post.excerpt || post.title,
        publishedAt: post.published_at || post.publishedAt,
        updatedAt: post.updated_at || post.updatedAt,
      }, moreBlogPosts(blogPosts, post.slug));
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

    publishHtml(
      "collections",
      injectSeoMain(
        shellPage(baseHtml, {
          title: HUB_META["/collections"].title,
          description: HUB_META["/collections"].description,
          canonical: `${site}/collections`,
          h1: HUB_META["/collections"].h1,
          path: "/collections",
        }),
        `<main>
          <h1>${escapeHtml(HUB_META["/collections"].h1)}</h1>
          <p>${escapeHtml(HUB_META["/collections"].description)}</p>
          <ul>${COLLECTION_LINKS.map((c) => `<li><a href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a></li>`)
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

    // Full academy lesson HTML is written in publishSupportingShells().
    // Do not overwrite those shells with summary-only copy.

    for (const { slug, title, seoTitle: customTitle, description, recipeSlugs: slugs } of SEASONAL_COLLECTIONS) {
      const recipeSlugs = slugs.map((s) => canonicalRecipeSlug(s));
      const recipeLis = recipeSlugs
        .filter(
          (s) =>
            !HARD_NOT_FOUND_RECIPE_SLUGS.has(s) &&
            (recipeSlugSet.has(s) || existsSync(resolve(publicDir, "recipe", s, "index.html")))
        )
        .map((s) => `<li><a href="${escapeHtml(publicRecipeHref(s))}">${escapeHtml(s.replace(/-/g, " "))}</a></li>`)
        .join("");
      publishHtml(
        `collections/${slug}`,
        injectSeoMain(
          shellPage(baseHtml, {
            title: seoTitle(title, customTitle),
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
          ${relatedLinksHtml(`/collections/${slug}`)}
          ${moreLinksHtml("More collections", moreCollections(slug))}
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
              .filter(
                (r) =>
                  r?.slug &&
                  r.noindex !== true &&
                  !gateBlocked.has(r.slug) &&
                  !HARD_NOT_FOUND_RECIPE_SLUGS.has(canonicalRecipeSlug(r.slug))
              )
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
                title: seoTitle(col.title || col.slug, collectionSeoTitle(col.slug, col.seo_title)),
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
          ${relatedLinksHtml(`/collections/${col.slug}`)}
          ${moreLinksHtml("More collections", moreCollections(col.slug))}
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
        const base = recipeSlug.slice(0, -"-egypt-mina".length);
        if (recipeSlugSet.has(base) || existsSync(resolve(publicDir, "recipe", base, "index.html"))) {
          resolvedTarget = `/recipe/${base}`;
          recipeSlug = base;
        } else {
          resolvedTarget = "/country/egypt";
          recipeSlug = null;
        }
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
          writeFileRetry(resolve(dir, "index.html"), dishRedirectHtml(resolvedTarget));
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
        writeFileRetry(resolve(dir, "index.html"), dishRedirectHtml(`/recipe/${recipeSlug}`));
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
