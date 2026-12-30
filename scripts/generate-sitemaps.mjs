/**
 * Generate segmented XML sitemaps for Bing Webmaster Tools and Google Search Console.
 *
 * Output (public/):
 *   sitemap.xml              — sitemap index (submit this URL)
 *   sitemap-pages.xml        — public marketing / browse hubs
 *   sitemap-recipes.xml      — /recipe/:slug (+ image title/caption when present)
 *   sitemap-countries.xml    — /country/:slug
 *   sitemap-blog.xml         — /blog/:slug (+ image when present)
 *
 * Dish / story / facet URL classes 301 or canonicalize away — they are NOT
 * listed in the sitemap index (empty files are removed if present).
 *
 * Run: npm run sitemap
 */
import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  canonicalCountrySlug,
  listCanonicalRedirects,
  toCountrySlug as canonicalToCountrySlug,
} from "../src/lib/countryCanonical.mjs";
import { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";
import { publishGateBlocks } from "../src/lib/publishGate.mjs";
import { isIndexHeld } from "../src/lib/indexHolds.mjs";
import { readLedger } from "./lib-content-dates.mjs";
import { pathOf, reconcileSitemaps, sitemapFilter } from "./lib-sitemap.mjs";
import { listSeoPillarPaths } from "../src/lib/seoPillars.mjs";
import { listComparisonGuidePaths } from "../src/lib/comparisonGuides.mjs";
import {
  RECIPE_SITEMAP_EXCLUDES,
  canonicalRecipeSlug,
} from "../src/lib/recipeSlugAliases.mjs";
import {
  SOFT404_HARD_NOT_FOUND,
  SOFT404_PATH_REDIRECTS,
} from "../src/lib/soft404PathRedirects.mjs";
import { recipeSchemaPhotos } from "../src/lib/recipeSchemaPhoto.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const publicDir = resolve(root, "public");
const site = "https://www.ladhaquest.com";
const ledger = readLedger();
const rejectPath = sitemapFilter();
/** Every URL written in this run, across all sitemap files. */
const written = new Set();

/** Paths nginx/app permanently redirect — never advertise these in sitemaps. */
const REDIRECT_FROM = new Set(
  listCanonicalRedirects().map((r) => r.from.replace(/\/+$/, "") || "/")
);

/** /recipe/* losers that 301 via soft404 maps — never advertise in sitemaps. */
const SOFT404_RECIPE_EXCLUDES = new Set(
  [...SOFT404_PATH_REDIRECTS, ...SOFT404_HARD_NOT_FOUND.map((p) => [p, null])]
    .filter(([from, to]) => {
      if (typeof from !== "string" || !from.startsWith("/recipe/")) return false;
      // Keep the winner in the sitemap when the only map is slash → no-slash.
      return to !== from.replace(/\/$/, "");
    })
    .map(([from]) => from.slice("/recipe/".length).replace(/\/$/, ""))
);

const RECIPE_EXCLUDE_SLUGS = new Set([
  ...RECIPE_SITEMAP_EXCLUDES,
  ...SOFT404_RECIPE_EXCLUDES,
]);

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

// Prefer process.env (Docker/Coolify build args) over local .env file.
const env = { ...loadEnv(), ...process.env };
const pub = publicSupabase();
// Coolify often sets SUPABASE_URL to a key or host without https:// — skip invalid values.
const url = firstHttpUrl(env.SUPABASE_URL, env.VITE_SUPABASE_URL, pub.url);
// Prefer JWT-shaped keys; Coolify sometimes puts a URL or garbage in *_KEY slots.
const keyCandidates = [
  env.SUPABASE_SECRET_KEY,
  env.SUPABASE_SERVICE_ROLE_KEY,
  env.SUPABASE_PUBLISHABLE_KEY,
  env.VITE_SUPABASE_PUBLISHABLE_KEY,
  pub.key,
];
const key =
  keyCandidates.map((v) => String(v || "").trim()).find((v) => v.startsWith("eyJ")) ||
  keyCandidates.map((v) => String(v || "").trim()).find((v) => v && !isHttpUrl(v) && v.length > 20) ||
  "";

function scrubCommittedSitemaps() {
  // Always drop empty redirect-class sitemaps from disk + index.
  for (const name of [
    "sitemap-dishes.xml",
    "sitemap-stories.xml",
    "sitemap-facets.xml",
    "sitemap-recipes-2.xml",
  ]) {
    const p = resolve(publicDir, name);
    if (existsSync(p)) unlinkSync(p);
  }

  const recipesPath = resolve(publicDir, "sitemap-recipes.xml");
  if (existsSync(recipesPath)) {
    let xml = readFileSync(recipesPath, "utf8");
    const before = xml.length;
    for (const slug of RECIPE_EXCLUDE_SLUGS) {
      const re = new RegExp(
        `\\s*<url>\\s*<loc>${site.replace(/\./g, "\\.")}/recipe/${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>[\\s\\S]*?</url>`,
        "g"
      );
      xml = xml.replace(re, "");
    }
    // Drop every *-egypt-mina import artefact (even without a sibling base URL).
    const locs = [...xml.matchAll(/<loc>https:\/\/www\.ladhaquest\.com\/recipe\/([^<]+)<\/loc>/g)].map(
      (m) => m[1]
    );
    for (const slug of locs) {
      if (!slug.endsWith("-egypt-mina")) continue;
      const re = new RegExp(
        `\\s*<url>\\s*<loc>${site.replace(/\./g, "\\.")}/recipe/${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>[\\s\\S]*?</url>`,
        "g"
      );
      xml = xml.replace(re, "");
    }
    // Drop /install utility URL if still present in pages sitemap.
    const pagesPath = resolve(publicDir, "sitemap-pages.xml");
    if (existsSync(pagesPath)) {
      let pagesXml = readFileSync(pagesPath, "utf8");
      const beforePages = pagesXml.length;
      pagesXml = pagesXml.replace(
        /\s*<url>\s*<loc>https:\/\/www\.ladhaquest\.com\/install<\/loc>[\s\S]*?<\/url>/g,
        ""
      );
      if (pagesXml.length !== beforePages) writeFileSync(pagesPath, pagesXml);
    }
    if (xml.length !== before) writeFileSync(recipesPath, xml);
  }

  mergeStaticPagesIntoCommittedSitemap();

  const indexChildren = [
    "sitemap-pages.xml",
    "sitemap-recipes.xml",
    "sitemap-countries.xml",
    "sitemap-blog.xml",
  ].filter((name) => existsSync(resolve(publicDir, name)));
  writeIndex(indexChildren);
  reconcileSitemaps();
  console.warn(
    `generate-sitemaps: scrubbed committed sitemaps (index children: ${indexChildren.join(", ")})`
  );
}

function mergeStaticPagesIntoCommittedSitemap() {
  const pagesPath = resolve(publicDir, "sitemap-pages.xml");
  if (!existsSync(pagesPath)) return;
  let xml = readFileSync(pagesPath, "utf8");
  const extras = [
    ...listSeoPillarPaths(),
    ...listComparisonGuidePaths(),
    "/academy",
    "/cooking-companion",
    "/collections/ramadan-iftar",
    "/collections/eid-celebration",
    "/collections/christmas-african-feast",
    "/collections/independence-day-cookout",
    "/collections/back-to-school-meal-prep",
    "/collections/cook-with-millet-fonio-sorghum",
    "/collections/dishes-with-no-chilli",
    "/collections/recipes-from-the-sahel",
    "/collections/street-food-you-can-make-at-home",
    "/collections/one-pot-dinners-under-30-minutes",
    "/academy/mise-en-place-african-kitchen",
    "/academy/know-your-heat-jiko-gas-electric",
    "/academy/tempering-spices-and-pepper-bases",
    "/academy/ugali-and-swallow-texture",
    "/academy/safe-fermentation-basics",
    "/academy/diaspora-grocery-strategy",
  ];
  let added = 0;
  for (const path of extras) {
    const loc = `${site}${path}`;
    if (xml.includes(`<loc>${loc}</loc>`)) continue;
    const day = formatLastmod(ledger[path]?.dateModified);
    xml = xml.replace(
      "</urlset>",
      `  <url>\n    <loc>${loc}</loc>\n${day ? `    <lastmod>${day}</lastmod>\n` : ""}    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>\n</urlset>`
    );
    added += 1;
  }
  writeFileSync(pagesPath, xml);
  if (added) {
    console.warn(`generate-sitemaps: added ${added} missing static URLs to sitemap-pages.xml`);
  }
}

if (!url || !key) {
  // Do not fail Coolify/Docker builds — scrub + keep committed public/sitemap*.xml.
  console.warn(
    "generate-sitemaps: missing/invalid SUPABASE_URL or API key — scrubbing existing public/sitemap*.xml"
  );
  scrubCommittedSitemaps();
  process.exit(0);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  Prefer: "count=exact",
};

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toCountrySlug(name) {
  return canonicalToCountrySlug(name);
}

/** "" when no real date is known; <lastmod> is optional. */
function formatLastmod(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function absoluteUrl(value) {
  const raw = String(value || "").trim();
  if (!raw || raw.startsWith("data:")) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  return `${site}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

function clip(value, max = 200) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trim()}…`;
}

function urlEntry({ loc, lastmod, changefreq = "weekly", priority = "0.6", image }) {
  const path = pathOf(loc);
  if (written.has(path) || rejectPath(path)) return "";
  written.add(path);
  const day = formatLastmod(ledger[path]?.dateModified || lastmod);
  const imageLoc = image ? absoluteUrl(image.loc) : "";
  const imageBlock = imageLoc
    ? `
    <image:image>
      <image:loc>${escapeXml(imageLoc)}</image:loc>${image.title ? `
      <image:title>${escapeXml(clip(image.title, 140))}</image:title>` : ""}${image.caption ? `
      <image:caption>${escapeXml(clip(image.caption))}</image:caption>` : ""}
    </image:image>`
    : "";
  return `  <url>
    <loc>${escapeXml(loc.startsWith("http") ? loc : `${site}${loc}`)}</loc>${day ? `\n    <lastmod>${day}</lastmod>` : ""}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${imageBlock}
  </url>`;
}

function writeUrlset(filename, all) {
  const entries = all.filter(Boolean);
  const hasImages = entries.some((entry) => entry.includes("<image:image>"));
  const xmlns = hasImages
    ? `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`
    : `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset ${xmlns}>
${entries.join("\n")}
</urlset>
`;
  writeFileSync(resolve(publicDir, filename), body);
  return filename;
}

function writeIndex(children) {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${children
  .map(
    (name) => `  <sitemap>
    <loc>${site}/${name}</loc>
  </sitemap>`
  )
  .join("\n")}
</sitemapindex>
`;
  writeFileSync(resolve(publicDir, "sitemap.xml"), body);
}

async function rpcJson(fn, body) {
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function loadIndexableCollectionPages() {
  let cols = [];
  try {
    cols = await fetchAll("collections", "slug,min_recipes", {
      filter: "is_active=eq.true",
      order: "slug.asc",
    });
  } catch {
    return [];
  }
  const pages = [];
  for (const c of cols) {
    const rows = await rpcJson("collection_recipes", { p_slug: c.slug });
    const min = Number(c.min_recipes) || 8;
    if (rows.length >= min) {
      pages.push({
        path: `/collections/${c.slug}`,
        priority: "0.75",
        changefreq: "weekly",
      });
    }
  }
  return pages;
}

async function fetchAll(table, select, { filter = "", order = "slug.asc" } = {}) {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    const qs = new URLSearchParams();
    qs.set("select", select);
    if (order) qs.set("order", order);
    // PostgREST: append filters as query params (e.g. slug=not.is.null)
    const filterPart = filter ? `&${filter}` : "";
    const res = await fetch(
      `${url}/rest/v1/${table}?${qs.toString()}${filterPart}&offset=${from}&limit=${pageSize}`,
      {
        headers: {
          ...headers,
          Range: `${from}-${from + pageSize - 1}`,
        },
      }
    );
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed ${table}: ${res.status} ${text}`);
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

function readStaticBlogSlugs() {
  const path = resolve(root, "src/data/blogPosts.ts");
  if (!existsSync(path)) return [];
  const src = readFileSync(path, "utf8");
  const slugs = [...src.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
  const dates = [...src.matchAll(/publishedAt:\s*"([^"]+)"/g)].map((m) => m[1]);
  return slugs.map((slug, i) => ({
    slug,
    published_at: dates[i] || "",
  }));
}

// —— Public hubs only (no auth-gated app surfaces) ——
const staticPages = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/recipes", priority: "0.9", changefreq: "daily" },
  { path: "/recipe-index", priority: "0.9", changefreq: "daily" },
  { path: "/countries", priority: "0.9", changefreq: "weekly" },
  { path: "/coverage", priority: "0.85", changefreq: "weekly" },
  { path: "/cooking-companion", priority: "0.8", changefreq: "monthly" },
  { path: "/continents", priority: "0.8", changefreq: "weekly" },
  { path: "/atlas", priority: "0.8", changefreq: "weekly" },
  { path: "/best", priority: "0.85", changefreq: "weekly" },
  { path: "/best/african-dishes", priority: "0.85", changefreq: "weekly" },
  { path: "/best/african-cuisines", priority: "0.85", changefreq: "weekly" },
  { path: "/best/african-stews", priority: "0.8", changefreq: "weekly" },
  { path: "/best/african-chicken-dishes", priority: "0.8", changefreq: "weekly" },
  { path: "/best/african-street-food", priority: "0.8", changefreq: "weekly" },
  { path: "/cite", priority: "0.6", changefreq: "monthly" },
  { path: "/cuisine-map", priority: "0.8", changefreq: "weekly" },
  { path: "/meals", priority: "0.7", changefreq: "weekly" },
  { path: "/ingredients", priority: "0.7", changefreq: "weekly" },
  { path: "/blog", priority: "0.8", changefreq: "weekly" },
  { path: "/about", priority: "0.5", changefreq: "monthly" },
  { path: "/contact", priority: "0.5", changefreq: "monthly" },
  // /install is a PWA utility surface — noindex, keep out of sitemaps
  { path: "/privacy-policy", priority: "0.3", changefreq: "yearly" },
  { path: "/cookies", priority: "0.3", changefreq: "yearly" },
  { path: "/terms-of-service", priority: "0.3", changefreq: "yearly" },
  { path: "/academy", priority: "0.75", changefreq: "monthly" },
  { path: "/collections", priority: "0.8", changefreq: "weekly" },
  { path: "/fuel-saving-cooking", priority: "0.75", changefreq: "monthly" },
  { path: "/guides", priority: "0.75", changefreq: "monthly" },
  { path: "/press", priority: "0.4", changefreq: "monthly" },
  { path: "/corrections", priority: "0.4", changefreq: "monthly" },
  { path: "/open-data", priority: "0.5", changefreq: "monthly" },
  // /passport is signed-in progress — keep out of sitemaps (page is noindex)
  // Academy lessons
  { path: "/academy/mise-en-place-african-kitchen", priority: "0.65", changefreq: "monthly" },
  { path: "/academy/know-your-heat-jiko-gas-electric", priority: "0.65", changefreq: "monthly" },
  { path: "/academy/tempering-spices-and-pepper-bases", priority: "0.65", changefreq: "monthly" },
  { path: "/academy/ugali-and-swallow-texture", priority: "0.65", changefreq: "monthly" },
  { path: "/academy/safe-fermentation-basics", priority: "0.65", changefreq: "monthly" },
  { path: "/academy/diaspora-grocery-strategy", priority: "0.65", changefreq: "monthly" },
  // Seasonal collections
  { path: "/collections/ramadan-iftar", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/eid-celebration", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/christmas-african-feast", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/independence-day-cookout", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/back-to-school-meal-prep", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/cook-with-millet-fonio-sorghum", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/dishes-with-no-chilli", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/recipes-from-the-sahel", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/street-food-you-can-make-at-home", priority: "0.7", changefreq: "weekly" },
  { path: "/collections/one-pot-dinners-under-30-minutes", priority: "0.7", changefreq: "weekly" },
  // Keyword pillars + comparison guides (cluster SEO)
  ...listSeoPillarPaths().map((path) => ({
    path,
    priority: "0.85",
    changefreq: "weekly",
  })),
  ...listComparisonGuidePaths().map((path) => ({
    path,
    priority: "0.75",
    changefreq: "monthly",
  })),
];

console.log("Fetching content from Supabase…");

let recipes, dishes, recipeCountries, dbBlog, collectionPages;
try {
  [recipes, dishes, recipeCountries, dbBlog, collectionPages] = await Promise.all([
    // Africa-first crawl graph: only African recipes enter sitemap-recipes.xml
    // (Global cookbook imports stay in the app but are demoted from search).
    fetchAll(
      "recipes",
      "id,slug,name,dish_id,summary,country,image_url,updated_at,created_at,is_african,continent,tags,history,category,status,noindex,content_rights_status",
      {
      // T11/T20: draft + noindex already excluded here; per-row T01 rights quarantine below.
      filter:
        "slug=not.is.null&status=eq.published&noindex=eq.false&or=(is_african.eq.true,continent.eq.Africa)",
      order: "slug.asc",
    }
    ),
    fetchAll("dishes", "id,slug,name,summary,updated_at,created_at,cultural_significance,continent,country", {
      filter: "slug=not.is.null",
      order: "slug.asc",
    }),
    // Country hubs in sitemap: African cuisines only (closes Global dilution).
    fetchAll("recipes", "country,updated_at", {
      filter:
        "country=not.is.null&status=eq.published&noindex=eq.false&or=(is_african.eq.true,continent.eq.Africa)",
      order: "country.asc",
    }),
    fetchAll("blog_posts", "slug,title,excerpt,image_url,published_at,updated_at,is_published", {
      filter: "is_published=eq.true&slug=not.is.null",
      order: "slug.asc",
    }).catch(() => []),
    loadIndexableCollectionPages().catch(() => []),
  ]);
} catch (err) {
  console.warn(
    "generate-sitemaps: Supabase fetch failed — scrubbing existing public/sitemap*.xml"
  );
  console.warn(err?.cause?.message || err?.message || err);
  scrubCommittedSitemaps();
  process.exit(0);
}

const COOKBOOK_RIGHTS_RE =
  /everything soup cookbook|b\.?\s*j\.?\s*hanson|michael mina|my egypt|cookbook of uganda|paula wolfert|anissa helou/i;
function isCookbookQuarantined(r) {
  const blob = [...(r.tags || []), r.history || "", r.category || ""].join(" ");
  return COOKBOOK_RIGHTS_RE.test(blob);
}

/** T01: exclude quarantined / needs_review rows (draft + noindex handled in fetch filter). */
function isRightsBlockedForSitemap(r) {
  const status = String(r.content_rights_status || "").toLowerCase();
  if (status === "quarantined" || status === "needs_review") return true;
  return isCookbookQuarantined(r);
}

const uniqueRecipes = new Map();
let excludedAlias = 0;
let excludedEgyptMinaDup = 0;
let excludedRights = 0;
for (const r of recipes) {
  if (!r.slug) continue;
  // T01: keep quarantined / cookbook-derived recipes out of the crawl graph.
  if (isRightsBlockedForSitemap(r)) {
    excludedRights++;
    continue;
  }
  // Public URL is ASCII-canonical; accented DB slugs are alias losers (T-A2).
  const publicSlug = canonicalRecipeSlug(r.slug);
  // Drop near-duplicate losers (alias pairs + soft404 recipe redirects).
  if (RECIPE_EXCLUDE_SLUGS.has(publicSlug) || publishGateBlocks(publicSlug) || isIndexHeld(publicSlug)) {
    excludedAlias += 1;
    continue;
  }
  // Never advertise *-egypt-mina import artefacts (even without a sibling).
  if (publicSlug.endsWith("-egypt-mina")) {
    excludedEgyptMinaDup += 1;
    continue;
  }
  uniqueRecipes.set(publicSlug, { ...r, slug: publicSlug });
}

const countryMap = new Map();
const africanCountryNames = new Set();
for (const row of recipeCountries) {
  const name = row.country?.trim();
  if (!name) continue;
  const rawSlug = toCountrySlug(name);
  const slug = canonicalCountrySlug(rawSlug);
  if (!slug) continue; // fusion / non-place labels
  const loc = `/country/${slug}`;
  if (REDIRECT_FROM.has(loc)) continue; // never sitemap a redirect target
  africanCountryNames.add(name.toLowerCase());
  const prev = countryMap.get(slug);
  const last = formatLastmod(row.updated_at);
  if (!prev || last > prev.lastmod) {
    countryMap.set(slug, { name, slug, lastmod: last });
  }
}

// /dish/* and /story/* 301 → /recipe/* (nginx). Do not advertise them.
void dishes;

const staticBlog = readStaticBlogSlugs();
const blogMap = new Map();
for (const p of staticBlog) blogMap.set(p.slug, p);
for (const p of dbBlog) {
  if (p.slug) blogMap.set(p.slug, p);
}

// Remove empty / legacy sitemaps that used to bloat the crawl graph.
const legacyExtra = [
  "sitemap-recipes-2.xml",
  "sitemap-dishes.xml",
  "sitemap-stories.xml",
  "sitemap-facets.xml",
];
for (const name of legacyExtra) {
  const p = resolve(publicDir, name);
  if (existsSync(p)) unlinkSync(p);
}

// Keyed by path: database collections overlap the static list. The first entry wins.
const pagesForSitemap = [
  ...[...staticPages, ...(collectionPages || [])]
    .reduce((map, p) => (map.has(p.path) ? map : map.set(p.path, p)), new Map())
    .values(),
];

const pagesFile = writeUrlset(
  "sitemap-pages.xml",
  pagesForSitemap.map((p) =>
    urlEntry({
      loc: p.path,
      changefreq: p.changefreq,
      priority: p.priority,
    })
  )
);

const recipesFile = writeUrlset(
  "sitemap-recipes.xml",
  [...uniqueRecipes.values()].map((r) =>
    urlEntry({
      loc: `/recipe/${r.slug}`,
      lastmod: recipeModifiedDate(r),
      changefreq: "weekly",
      priority: "0.8",
      image: recipeSchemaPhotos(r, site).length
        ? {
            loc: recipeSchemaPhotos(r, site)[0],
            title: r.name,
            caption: [r.name, r.country, r.summary].filter(Boolean).join(" — "),
          }
        : null,
    })
  )
);

const countriesFile = writeUrlset(
  "sitemap-countries.xml",
  [...countryMap.values()]
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map((c) =>
      urlEntry({
        loc: `/country/${c.slug}`,
        lastmod: c.lastmod,
        changefreq: "weekly",
        priority: "0.75",
      })
    )
);

const blogFile = writeUrlset(
  "sitemap-blog.xml",
  [...blogMap.values()].map((p) =>
    urlEntry({
      loc: `/blog/${p.slug}`,
      lastmod: p.updated_at || p.published_at,
      changefreq: "monthly",
      priority: "0.65",
      image: p.image_url
        ? {
            loc: p.image_url,
            title: p.title || p.slug,
            caption: p.excerpt || p.title,
          }
        : null,
    })
  )
);

const children = [pagesFile, recipesFile, countriesFile, blogFile];
writeIndex(children);

// Point robots.txt at the index only
const robotsPath = resolve(publicDir, "robots.txt");
let robots = existsSync(robotsPath) ? readFileSync(robotsPath, "utf8") : "User-agent: *\nAllow: /\n\n";
robots = robots.replace(/\n?Sitemap:.*\n?/g, "\n");
if (!robots.endsWith("\n")) robots += "\n";
robots += `Sitemap: ${site}/sitemap.xml\n`;
writeFileSync(robotsPath, robots.replace(/\n{3,}/g, "\n\n"));

const imageCount = [...uniqueRecipes.values()].filter((r) => recipeSchemaPhotos(r, site).length).length;
const summary = {
  generatedAt: new Date().toISOString(),
  site,
  submitInBing: `${site}/sitemap.xml`,
  submitInGsc: `${site}/sitemap.xml`,
  files: children,
  excluded: {
    aliasOrSoft404: excludedAlias,
    egyptMinaWhenBaseExists: excludedEgyptMinaDup,
    cookbookRightsQuarantine: excludedRights,
  },
  counts: {
    pages: pagesForSitemap.length,
    t36Collections: (collectionPages || []).length,
    recipes: uniqueRecipes.size,
    recipeImages: imageCount,
    countries: countryMap.size,
    blog: blogMap.size,
    totalUrls:
      pagesForSitemap.length +
      uniqueRecipes.size +
      countryMap.size +
      blogMap.size,
  },
};

writeFileSync(resolve(publicDir, "sitemap-manifest.json"), JSON.stringify(summary, null, 2));
reconcileSitemaps();
console.log(readFileSync(resolve(publicDir, "sitemap-manifest.json"), "utf8"));

// Guard: never ship redirect losers or empty redirect-class sitemaps.
const shippedRecipes = readFileSync(resolve(publicDir, "sitemap-recipes.xml"), "utf8");
const leaked = [...RECIPE_EXCLUDE_SLUGS].filter((slug) =>
  shippedRecipes.includes(`/recipe/${slug}<`)
);
if (leaked.length) {
  throw new Error(
    `generate-sitemaps: sitemap-recipes.xml still contains excluded slugs: ${leaked.join(", ")}`
  );
}
for (const name of ["sitemap-dishes.xml", "sitemap-stories.xml", "sitemap-facets.xml"]) {
  if (existsSync(resolve(publicDir, name))) {
    throw new Error(`generate-sitemaps: unexpected empty redirect-class file still present: ${name}`);
  }
}
const shippedIndex = readFileSync(resolve(publicDir, "sitemap.xml"), "utf8");
for (const name of ["sitemap-dishes.xml", "sitemap-stories.xml", "sitemap-facets.xml"]) {
  if (shippedIndex.includes(name)) {
    throw new Error(`generate-sitemaps: sitemap index still advertises ${name}`);
  }
}
