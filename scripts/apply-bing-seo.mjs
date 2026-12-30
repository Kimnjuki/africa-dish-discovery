/**
 * Apply Bing Webmaster remediations to committed public SEO shells:
 * lengthen thin meta descriptions, publish /best and /cite shells,
 * and add those URLs to sitemap-pages.xml.
 *
 *   node scripts/apply-bing-seo.mjs
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BEST_LISTS, BEST_METHODOLOGY, BEST_SEO } from "../src/lib/bestRankings.mjs";
import { CITE_ANCHORS, CITE_BOILERPLATE, CITE_SEO, CITE_SNIPPETS } from "../src/lib/citeKit.mjs";
import { COLLECTION_SEO, collectionSeoDescription } from "../src/lib/collectionSeo.mjs";
import { HUB_META, HOME_DESCRIPTION, HOME_KEYWORDS } from "../src/lib/hubMeta.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
import {
  META_DESC_MIN,
  cleanMetaText,
  clipSeoDescription,
  ensureSeoDescription,
  completeRecipeDescription,
  recipeFactsFromShell,
} from "../src/lib/seoDescription.mjs";
import { readLedger } from "./lib-content-dates.mjs";
import { isoDay } from "../src/lib/contentDates.mjs";
import { countryDisplayName, INDEXABLE_AFRICAN_COUNTRY_SLUGS } from "../src/lib/countryCanonical.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(root, "public");
const site = "https://www.ladhaquest.com";

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function writeRetry(file, contents) {
  mkdirSync(dirname(file), { recursive: true });
  let lastErr;
  for (let i = 0; i < 8; i++) {
    try {
      writeFileSync(file, contents);
      return;
    } catch (err) {
      lastErr = err;
      sleep(80 * (i + 1));
    }
  }
  throw lastErr;
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function walkHtml(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, acc);
    else if (entry.name === "index.html" || entry.name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

function pathFromFile(file) {
  const rel = file.slice(publicDir.length).replace(/\\/g, "/");
  if (rel === "/index.html") return "/";
  return rel.replace(/\/index\.html$/, "") || "/";
}

function readMeta(html, name) {
  const re = new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`, "i");
  const m = html.match(re);
  return m ? decodeHtml(m[1]) : "";
}

function readTitle(html) {
  const m = html.match(/<title>([^<]*)<\/title>/i);
  return m ? decodeHtml(m[1]) : "";
}

function setMetaDescription(html, description) {
  const safe = escapeHtml(description);
  let out = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safe}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safe}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safe}" />`
  );
  return out;
}

function setKeywords(html, keywords) {
  return html.replace(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtml(keywords)}" />`
  );
}

function recipeExists(slug) {
  const file = resolve(publicDir, "recipe", canonicalRecipeSlug(slug), "index.html");
  // Published noindex recipes keep a shell but must not be promoted in lists.
  return existsSync(file) && !/<meta name="robots" content="noindex/i.test(readFileSync(file, "utf8"));
}

function publishedDishes(list) {
  return (list.dishes || []).filter((dish) => recipeExists(dish.slug));
}

function cuisineRanking() {
  const rows = [];
  for (const slug of INDEXABLE_AFRICAN_COUNTRY_SLUGS) {
    const file = resolve(publicDir, "country", slug, "index.html");
    if (!existsSync(file)) continue;
    const html = readFileSync(file, "utf8");
    const count = [...html.matchAll(/href="\/recipe\/[^"]+"/g)].length;
    rows.push({
      slug,
      name: countryDisplayName(slug) || slug,
      count,
    });
  }
  rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return rows;
}

function exploreHtml(canonical) {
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
            <li><a href="/east-african-recipes">East African recipes</a></li>
            <li><a href="/sahel-recipes">Sahel recipes</a></li>
            <li><a href="/african-street-food">African street food</a></li>
            <li><a href="/academy">Cooking Academy</a></li>
            <li><a href="/cooking-companion">Cooking companion</a></li>
            <li><a href="${canonical}">Canonical page</a></li>
          </ul>`;
}

function shellFromTemplate(template, { title, description, canonical, keywords, mainHtml }) {
  let out = template;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  out = setMetaDescription(out, description);
  if (keywords) out = setKeywords(out, keywords);
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canonical}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(/<main>[\s\S]*?<\/main>/i, mainHtml);
  // The template's WebPage node describes /countries.
  const h1 = decodeHtml(mainHtml.match(/<h1>([^<]*)<\/h1>/)?.[1] || title);
  out = out.replace(/<script type="application\/ld\+json">(\{[^<]*"@type":"WebPage"[\s\S]*?)<\/script>/, (_m, body) => {
    const { dateModified, ...page } = JSON.parse(body);
    return `<script type="application/ld+json">${JSON.stringify({ ...page, name: h1, description, url: canonical })}</script>`;
  });
  return out;
}

function patchHonestCounts(html) {
  return html
    .replaceAll("2,100+ authentic recipes", "published recipes from all 54 countries")
    .replaceAll("2,100+ recipes", "published recipes from all 54 countries")
    .replaceAll("2,100+", "1,300+")
    .replaceAll("Browse 2,100+", "Browse published");
}

function describePage(path, html) {
  if (path === "/") return HOME_DESCRIPTION;
  if (HUB_META[path]) return HUB_META[path].description;
  if (path.startsWith("/collections/")) {
    const slug = path.slice("/collections/".length);
    return collectionSeoDescription(slug, readMeta(html, "description"));
  }
  if (path.startsWith("/recipe/")) {
    const slug = path.slice("/recipe/".length);
    const override = RECIPE_SEO_OVERRIDES[slug] || RECIPE_SEO_OVERRIDES[canonicalRecipeSlug(slug)];
    const current = readMeta(html, "description");
    const h1 = decodeHtml((html.match(/<article[^>]*>\s*<h1>([^<]*)<\/h1>/i) || [])[1] || "");
    const name = h1 || readTitle(html).replace(/\s+Recipe.*$/i, "").replace(/\s+\|.*$/, "").trim();
    const country = decodeHtml((html.match(/<strong>Country:<\/strong>\s*([^<·]+)/i) || [])[1] || "").trim();
    return completeRecipeDescription({
      text: override?.description || current,
      name: name || current,
      country,
      facts: recipeFactsFromShell(html),
      curated: Boolean(override?.description),
    });
  }
  const current = readMeta(html, "description");
  if (current.length >= META_DESC_MIN) return clipSeoDescription(current);
  const h1 = (html.match(/<h1>([^<]*)<\/h1>/i) || [])[1] || readTitle(html);
  return ensureSeoDescription(
    current || decodeHtml(h1),
    "Open this LadhaQuest page for African recipes, country context, and cookable methods."
  );
}

function patchPublicHtml() {
  const files = walkHtml(publicDir);
  let patched = 0;
  let shortBefore = 0;
  for (const file of files) {
    const path = pathFromFile(file);
    if (path === "/pantry" || path === "/404.html") continue;
    if (path.startsWith("/dish/") || path.startsWith("/story/")) continue;
    let html = readFileSync(file, "utf8");
    // Cultural notes are not recipes: padding their description would promise a method.
    if (html.includes("data-lq-cultural-note")) continue;
    const current = readMeta(html, "description");
    if (current && current.length < META_DESC_MIN) shortBefore += 1;
    const next = describePage(path, html);
    let out = html;
    if (next && next !== current) out = setMetaDescription(out, next);
    if (path === "/") {
      out = setKeywords(out, HOME_KEYWORDS);
      out = out.replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="LadhaQuest | Authentic African Recipes from 54 Countries" />`
      );
    }
    out = patchHonestCounts(out);
    if (out !== html) {
      writeRetry(file, out);
      patched += 1;
    }
  }
  return { files: files.length, patched, shortBefore };
}

function writeBestAndCite(template) {
  const cuisines = cuisineRanking();
  writeRetry(
    resolve(publicDir, "data", "cuisine-rankings.json"),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString().slice(0, 10),
        methodology: BEST_METHODOLOGY,
        rows: cuisines,
      },
      null,
      2
    )}\n`
  );

  const hubItems = BEST_LISTS.map(
    (list) =>
      `<li><a href="${list.path}">${escapeHtml(list.h1)}</a> — ${escapeHtml(list.description)}</li>`
  ).join("");
  writeRetry(
    resolve(publicDir, "best", "index.html"),
    shellFromTemplate(template, {
      title: BEST_SEO.hub.title,
      description: BEST_SEO.hub.description,
      canonical: `${site}/best`,
      keywords: BEST_SEO.hub.keywords,
      mainHtml: `<main>
          <h1>${escapeHtml(BEST_SEO.hub.h1)}</h1>
          <p>${escapeHtml(BEST_SEO.hub.description)}</p>
          <p>${escapeHtml(BEST_METHODOLOGY)}</p>
          <ul>${hubItems}</ul>
          ${exploreHtml(`${site}/best`)}
        </main>`,
    })
  );

  for (const list of BEST_LISTS) {
    let body = "";
    if (list.kind === "cuisines") {
      body = `<ol>${cuisines
        .map(
          (row, i) =>
            `<li>${i + 1}. <a href="/country/${escapeHtml(row.slug)}">${escapeHtml(row.name)}</a> — ${row.count} published recipes</li>`
        )
        .join("")}</ol>`;
    } else {
      const dishes = publishedDishes(list);
      body = `<ol>${dishes
        .map(
          (dish, i) =>
            `<li>${i + 1}. <a href="/recipe/${escapeHtml(canonicalRecipeSlug(dish.slug))}">${escapeHtml(
              dish.name
            )}</a> (${escapeHtml(dish.country)}) — ${escapeHtml(dish.note)}</li>`
        )
        .join("")}</ol>`;
    }
    writeRetry(
      resolve(publicDir, list.path.slice(1), "index.html"),
      shellFromTemplate(template, {
        title: list.title,
        description: list.description,
        canonical: `${site}${list.path}`,
        keywords: list.keywords,
        mainHtml: `<main>
          <h1>${escapeHtml(list.h1)}</h1>
          <p>${escapeHtml(list.blurb)}</p>
          <p>${escapeHtml(BEST_METHODOLOGY)}</p>
          ${body}
          <h2>More rankings</h2>
          <ul>${BEST_LISTS.filter((other) => other.path !== list.path)
            .map((other) => `<li><a href="${other.path}">${escapeHtml(other.h1)}</a></li>`)
            .join("")}</ul>
          <p><a href="/best">All LadhaQuest rankings</a> · <a href="/cite">Cite these lists</a> · <a href="/atlas">African Food Atlas</a></p>
          ${exploreHtml(`${site}${list.path}`)}
        </main>`,
      })
    );
  }

  const anchors = CITE_ANCHORS.map(
    (row) =>
      `<li><a href="${escapeHtml(row.href)}">${escapeHtml(row.anchor)}</a> — ${escapeHtml(row.note)}</li>`
  ).join("");
  const snippets = CITE_SNIPPETS.map(
    (row) => `<li><strong>${escapeHtml(row.label)}:</strong> ${escapeHtml(row.text)}</li>`
  ).join("");
  writeRetry(
    resolve(publicDir, "cite", "index.html"),
    shellFromTemplate(template, {
      title: CITE_SEO.title,
      description: CITE_SEO.description,
      canonical: `${site}/cite`,
      keywords: CITE_SEO.keywords,
      mainHtml: `<main>
          <h1>${escapeHtml(CITE_SEO.h1)}</h1>
          <p>${escapeHtml(CITE_SEO.description)}</p>
          <h2>Recommended anchors</h2>
          <ul>${anchors}</ul>
          <h2>Boilerplate</h2>
          <p>${escapeHtml(CITE_BOILERPLATE)}</p>
          <h2>Copy-ready snippets</h2>
          <ul>${snippets}</ul>
          <p><a href="/press">Press kit</a> · <a href="/open-data">Open data</a> · <a href="/llms.txt">llms.txt</a></p>
          ${exploreHtml(`${site}/cite`)}
        </main>`,
    })
  );

  return { cuisineCount: cuisines.length };
}

function ensureSitemapUrls() {
  const file = resolve(publicDir, "sitemap-pages.xml");
  if (!existsSync(file)) return 0;
  let xml = readFileSync(file, "utf8");
  const urls = ["/best", "/cite", ...BEST_LISTS.map((list) => list.path)];
  let added = 0;
  const ledger = readLedger();
  for (const path of urls) {
    const loc = `${site}${path}`;
    if (xml.includes(`<loc>${loc}</loc>`)) continue;
    const day = isoDay(ledger[path]?.dateModified);
    const block = `  <url>
    <loc>${loc}</loc>${day ? `\n    <lastmod>${day}</lastmod>` : ""}
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
`;
    xml = xml.replace("</urlset>", `${block}</urlset>`);
    added += 1;
  }
  if (added) writeRetry(file, xml);
  return added;
}

function loadDotEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    const key = line.slice(0, i).trim();
    const value = line.slice(i + 1).trim().replace(/^"|"$/g, "");
    if (key && process.env[key] == null) process.env[key] = value;
  }
}

function supabaseConfig() {
  loadDotEnv();
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    "";
  if (!/^https?:\/\//.test(url) || !key) return null;
  return { url, key };
}

async function fetchPublishedCollectionRecipes(cfg, slug) {
  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    "Content-Type": "application/json",
  };
  const idsRes = await fetch(`${cfg.url}/rest/v1/rpc/collection_recipes`, {
    method: "POST",
    headers,
    body: JSON.stringify({ p_slug: slug }),
  });
  const idRows = idsRes.ok ? await idsRes.json() : [];
  const recipeIds = (Array.isArray(idRows) ? idRows : []).map((r) => r.recipe_id).filter(Boolean);
  const recs = [];
  for (let i = 0; i < recipeIds.length; i += 80) {
    const chunk = recipeIds.slice(i, i + 80);
    const recRes = await fetch(
      `${cfg.url}/rest/v1/recipes?select=slug,name,status,noindex&id=in.(${chunk.join(",")})&status=eq.published`,
      { headers }
    );
    if (recRes.ok) recs.push(...(await recRes.json()));
  }
  return recs
    .filter((r) => r?.slug && r.noindex !== true)
    .sort((a, b) => String(a.name || a.slug).localeCompare(String(b.name || b.slug)));
}

async function refillCollectionShells() {
  const cfg = supabaseConfig();
  if (!cfg) return { skipped: true, filled: 0 };
  let filled = 0;
  for (const slug of Object.keys(COLLECTION_SEO)) {
    const file = resolve(publicDir, "collections", slug, "index.html");
    if (!existsSync(file)) continue;
    if (
      ["ramadan-iftar", "eid-celebration", "christmas-african-feast", "independence-day-cookout", "back-to-school-meal-prep"].includes(
        slug
      )
    ) {
      continue;
    }
    let recs = [];
    try {
      recs = await fetchPublishedCollectionRecipes(cfg, slug);
    } catch {
      continue;
    }
    if (!recs.length) continue;
    let html = readFileSync(file, "utf8");
    const description = COLLECTION_SEO[slug].description;
    const recipeLis = recs
      .map((r) => {
        const href = `/recipe/${canonicalRecipeSlug(r.slug)}`;
        return `<li><a href="${escapeHtml(href)}">${escapeHtml(r.name || r.slug)}</a></li>`;
      })
      .join("");
    const next = html.replace(
      /(<main>\s*<h1>[\s\S]*?<\/h1>\s*)<p>[\s\S]*?<\/p>\s*<ul>[\s\S]*?<\/ul>/i,
      `$1<p>${escapeHtml(description)}</p>\n          <ul>${recipeLis}</ul>`
    );
    if (next !== html) {
      writeRetry(file, next);
      filled += 1;
    }
  }
  return { skipped: false, filled };
}

function patchIndexHtml() {
  for (const file of [resolve(root, "index.html"), resolve(publicDir, "index.html")]) {
    if (!existsSync(file)) continue;
    let html = readFileSync(file, "utf8");
    html = setMetaDescription(html, HOME_DESCRIPTION);
    html = setKeywords(html, HOME_KEYWORDS);
    html = patchHonestCounts(html);
    html = html.replace(
      /content="Cook authentic African food at home\.[^"]*"/g,
      `content="${escapeHtml(HOME_DESCRIPTION)}"`
    );
    writeRetry(file, html);
  }
}

const template = readFileSync(resolve(publicDir, "countries", "index.html"), "utf8");
patchIndexHtml();
const rankStats = writeBestAndCite(template);
const htmlStats = patchPublicHtml();
const collectionShells = await refillCollectionShells();
const sitemapAdded = ensureSitemapUrls();

let stillShort = 0;
const shortSamples = [];
for (const file of walkHtml(publicDir)) {
  const path = pathFromFile(file);
  if (path === "/pantry" || path === "/404.html") continue;
  if (path.startsWith("/dish/") || path.startsWith("/story/")) continue;
  const html = readFileSync(file, "utf8");
  if (html.includes("data-lq-cultural-note")) continue;
  const desc = readMeta(html, "description");
  if (desc.length < META_DESC_MIN) {
    stillShort += 1;
    if (shortSamples.length < 12) shortSamples.push(`${path} (${desc.length}) ${desc}`);
  }
}

console.log(
  JSON.stringify(
    {
      htmlStats,
      rankStats,
      sitemapAdded,
      stillShort,
      shortSamples,
      collections: Object.keys(COLLECTION_SEO).length,
      collectionShells,
    },
    null,
    2
  )
);
