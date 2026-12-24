/**
 * Restore Recipe schema destinations for dish/recipe URLs that currently
 * 404 or 301 to a country hub.
 *
 *   node scripts/repair-recipe-schema-redirects.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { recipeSchemaImageList, toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";
import { howToStepName, recipeSchemaName } from "../src/lib/recipeSchemaPolicy.mjs";
import { resolveRecipeSeo } from "../src/lib/recipeSeoOverrides.mjs";
import { recipeSeoDescription, clipSeoDescription } from "../src/lib/seoDescription.mjs";
import { canonicalCountrySlug, toCountrySlug } from "../src/lib/countryCanonical.mjs";
import {
  canonicalRecipeSlug,
  asciiFoldSlug,
} from "../src/lib/recipeSlugAliases.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import {
  buildDishRecipeIndexes,
  resolveDishRecipeSlug,
} from "../src/lib/dishRecipeRedirect.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";

const SKIP_PEERS = {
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
  "vetkoek-with-mince-south-africa": "vetkoek-south-africa",
  "pepesup-equatorial-guinea": "pepesoup-carne-eq-guinea",
  "zrig-bidhan-mauritania": "zrig-mauritania",
  "dholl-puri-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "dholl-puri-with-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "ladob-sweet-seychelles": "ladob-seychelles",
  "chere-gambia": "chereh-gambia",
  "spinach-stew-car": "ngunza-car-central-african-republic",
  "botswana-seswaa-botswana": "seswaa-botswana",
  "botswana-seswaa": "seswaa-botswana",
  "palava-sauce-liberia-ghana": "palava-sauce-liberia",
  "obe-ata-nigerian-red-stew": "obe-ata-nigeria",
  "sukuma-wiki-kenyan-collard-greens-kenya": "sukuma-wiki-kenya",
  "gabonese-nyembwe-chicken-gabon": "nyembwe-chicken-gabon",
  "plasas-sierra-leone-greens-sierra-leone": "plasas-leafy-greens-stew-sierra-leone",
  "zambian-nshima-with-ifisashi-zambia": "nshima-zambia",
  "moroccan-couscous-morocco": "couscous-morocco",
  "couscous-royale-morocco": "couscous-morocco",
  "libyan-bazeen-libya": "bazeen-libya",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina": "kofta-kebab",
  "egyptian-falafel-egypt": "taameya",
  "swazi-emasi-etinkhobe-soured-milk-with-pumpkin-eswatini": "swazi-emasi-etinkhobe",
  "fruta-pao-assada-sao-tome-and-principe": "fruta-pao-assada-sao-tome-and-principe",
};

const DROP_ALIAS_LOSERS = new Set([
  "date-chutney-egypt-mina",
  "harissa-ratatouille-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "kontonmire-cocoyam-fufu-ghana",
]);

const GSC_EXTRA = [
  "/recipe/chimodho-zimbabwe",
  "/recipe/isombe-rwanda-drc",
  "/recipe/dumboy-liberia",
  "/recipe/okpeye-nigeria",
  "/recipe/obushera-uganda",
  "/recipe/obe-ata-nigerian-red-stew",
  "/recipe/chambo-ya-kuuka-malawi",
  "/recipe/luwombo-steamed-uganda",
  "/recipe/chapati-with-kidney-bean-stew",
  "/recipe/matooke-groundnut-sauce-uganda",
  "/recipe/dholl-puri-cari-gros-pois-mauritius",
  "/recipe/palava-sauce-liberia-ghana",
  "/recipe/fruta-pão-assada-sao-tome-and-principe",
  "/recipe/date-chutney-egypt-mina",
  "/recipe/harissa-ratatouille-egypt-mina",
  "/recipe/beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "/recipe/kontonmire-cocoyam-fufu-ghana",
  "/dish/kontonmire-cocoyam-fufu-ghana",
];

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
          return String(
            item.instruction || item.text || item.description || item.name || item.ingredient || ""
          ).trim();
        }
        return String(item || "").trim();
      })
      .filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    try {
      return asList(JSON.parse(value));
    } catch {
      return value
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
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
if (!api.startsWith("http") || !key) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}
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

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,image_url,ingredients,steps,summary,brief_description,history,category,servings,prep_time,cook_time,prep_time_minutes,cook_time_minutes,total_time_minutes,created_at,updated_at,dish_id,is_african,content_rights_status"
);
const dishes = await fetchAll("dishes?select=id,slug,name,country");
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const dishesBySlug = new Map(dishes.map((d) => [d.slug, d]));

function isPublished(r) {
  return Boolean(r && r.status === "published" && r.noindex !== true);
}

function publishedSlugSet() {
  return new Set(recipes.filter(isPublished).map((r) => r.slug));
}

function publicSlugFor(recipe) {
  const slug = recipe.slug;
  const folded = asciiFoldSlug(slug);
  if (folded !== slug) return folded;
  if (slug.endsWith("-egypt-mina")) {
    const base = slug.slice(0, -"-egypt-mina".length);
    const existing = bySlug.get(base);
    if (!existing || existing.slug === slug) return base;
  }
  return slug;
}

function findRecipe(slug) {
  return (
    bySlug.get(slug) ||
    bySlug.get(canonicalRecipeSlug(slug)) ||
    bySlug.get(asciiFoldSlug(slug)) ||
    recipes.find((r) => asciiFoldSlug(r.slug) === asciiFoldSlug(slug)) ||
    null
  );
}

function findPublishedTarget(slug, dish) {
  const published = recipes.filter(isPublished);
  const publishedBySlug = new Map(published.map((r) => [r.slug, r]));
  const peer = SKIP_PEERS[slug];
  if (peer && publishedBySlug.has(peer)) return peer;
  if (publishedBySlug.has(slug) && !DROP_ALIAS_LOSERS.has(slug)) return slug;
  const canon = canonicalRecipeSlug(slug);
  if (canon !== slug && publishedBySlug.has(canon) && !DROP_ALIAS_LOSERS.has(slug)) return canon;
  const folded = asciiFoldSlug(slug);
  if (publishedBySlug.has(folded)) return folded;
  if (slug.endsWith("-egypt-mina")) {
    const base = slug.slice(0, -"-egypt-mina".length);
    if (publishedBySlug.has(base)) return base;
  }
  const indexes = buildDishRecipeIndexes(published);
  const resolved = resolveDishRecipeSlug(
    dish || { slug, name: findRecipe(slug)?.name, country: findRecipe(slug)?.country },
    indexes
  );
  if (resolved && publishedBySlug.has(canonicalRecipeSlug(resolved))) {
    return canonicalRecipeSlug(resolved);
  }
  if (resolved && publishedBySlug.has(resolved)) return resolved;
  return null;
}

const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
const sources = new Map();
for (const blockName of [
  /map \$lq_dish_path \$lq_dish_recipe_redirect \{([\s\S]*?)\n\}/,
  /map \$lq_dish_path \$lq_soft404_redirect \{([\s\S]*?)\n\}/,
]) {
  const block = nginx.match(blockName)?.[1] || "";
  for (const line of block.split("\n")) {
    const m = line.match(/^\s+(\/(?:dish|story|recipe)\/\S+)\s+(\/\S+);/);
    if (m && (m[2].startsWith("/country/") || m[2] === "/countries")) sources.set(m[1], m[2]);
  }
}
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (to.startsWith("/country/") || to === "/countries") sources.set(from, to);
}
for (const path of GSC_EXTRA) sources.set(path, sources.get(path) || "");

const resolutions = [];
const toPublish = new Map();
for (const from of [...sources.keys()].sort()) {
  const slug = from.replace(/^\/(?:dish|story|recipe)\//, "");
  if (!slug || slug.length < 3) continue;
  const dish = dishesBySlug.get(slug);
  let targetSlug = findPublishedTarget(slug, dish);
  const recipe = findRecipe(slug);
  if (!targetSlug && recipe) {
    targetSlug = publicSlugFor(recipe);
    toPublish.set(recipe.slug, recipe);
  }
  if (!targetSlug && dish) {
    const byName = recipes.find(
      (r) =>
        String(r.name || "").toLowerCase() === String(dish.name || "").toLowerCase() &&
        String(r.country || "").toLowerCase() === String(dish.country || "").toLowerCase()
    );
    if (byName) {
      if (isPublished(byName)) targetSlug = publicSlugFor(byName);
      else {
        targetSlug = publicSlugFor(byName);
        toPublish.set(byName.slug, byName);
      }
    }
  }
  resolutions.push({
    from,
    slug,
    target: targetSlug ? `/recipe/${targetSlug}` : "",
    recipeSlug: recipe?.slug || "",
  });
}

const unresolved = resolutions.filter((r) => !r.target);
console.log(
  JSON.stringify(
    {
      sources: resolutions.length,
      resolved: resolutions.length - unresolved.length,
      publish: toPublish.size,
      unresolved: unresolved.map((r) => r.from),
    },
    null,
    2
  )
);

const AFRICAN_COUNTRIES = new Set(
  recipes
    .filter((r) => r.is_african && r.country)
    .map((r) => String(r.country).trim().toLowerCase())
);

async function readinessMap() {
  const rows = await fetchAll(
    "recipe_publish_readiness?select=id,slug,blockers,content_rights_status,is_african,country"
  );
  return new Map(rows.map((r) => [r.slug, r]));
}

let ready = await readinessMap();
for (const recipe of [...toPublish.values()]) {
  const info = ready.get(recipe.slug);
  const rights = String(recipe.content_rights_status || info?.content_rights_status || "").toLowerCase();
  if (rights === "quarantined" || rights === "needs_review") {
    toPublish.delete(recipe.slug);
    continue;
  }
  const blockers = info?.blockers || [];
  if (
    blockers.includes("non_african_pending_d1") &&
    AFRICAN_COUNTRIES.has(String(recipe.country || "").trim().toLowerCase())
  ) {
    const res = await fetch(`${api}/rest/v1/recipes?id=eq.${recipe.id}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ is_african: true, continent: "Africa" }),
    });
    if (!res.ok) {
      console.error("is_african patch failed", recipe.slug, await res.text());
      process.exit(1);
    }
    recipe.is_african = true;
  }
}

ready = await readinessMap();
for (const recipe of [...toPublish.values()]) {
  const blockers = ready.get(recipe.slug)?.blockers || [];
  if (blockers.length) {
    console.warn("skip publish", recipe.slug, blockers.join(","));
    toPublish.delete(recipe.slug);
  }
}

const now = new Date().toISOString();
for (const recipe of toPublish.values()) {
  const res = await fetch(`${api}/rest/v1/recipes?id=eq.${recipe.id}`, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({
      status: "published",
      noindex: false,
      published_at: recipe.published_at || now,
    }),
  });
  if (!res.ok) {
    console.error("publish failed", recipe.slug, res.status, await res.text());
    process.exit(1);
  }
  recipe.status = "published";
  recipe.noindex = false;
}
console.log(`Published ${toPublish.size} recipes`);

for (const row of resolutions) {
  if (!row.target) continue;
  const slug = row.target.slice("/recipe/".length);
  const recipe = findRecipe(slug) || recipes.find((r) => publicSlugFor(r) === slug);
  if (recipe && isPublished(recipe)) continue;
  if (existsSync(resolve(root, "public/recipe", slug, "index.html"))) continue;
  row.target = "";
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
  const ingredients = asList(recipe.ingredients).slice(0, 40);
  const steps = asList(recipe.steps).slice(0, 30);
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
    recipeInstructions: (steps.length ? steps : [`Prepare ${recipe.name} and serve.`]).map(
      (text, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: howToStepName(text, i),
        text,
        url: `${canonical}#step${i + 1}`,
        image,
      })
    ),
    author: { "@type": "Organization", name: "LadhaQuest", url: site },
    publisher: { "@type": "Organization", name: "LadhaQuest", url: site },
    url: canonical,
    mainEntityOfPage: canonical,
    isAccessibleForFree: true,
    datePublished: recipe.created_at || undefined,
    dateModified: recipe.updated_at || recipe.created_at || undefined,
  };
  const countrySlug = recipe.country
    ? canonicalCountrySlug(toCountrySlug(recipe.country))
    : "";
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canonical}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canonical}" />`
  );
  html = html.replace(
    /<meta property="og:image" content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(image)}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta name="twitter:image" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`
  );
  html = html.replace(
    /<script type="application\/ld\+json" id="recipe-schema-[^"]*">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="recipe-schema-${escapeHtml(publicSlug)}">${JSON.stringify(schema)}</script>`
  );
  const article = `
          <article itemscope itemtype="https://schema.org/Recipe">
    <h1>${escapeHtml(recipe.name)}</h1>
    <p>${escapeHtml(description)}</p>
    <p><strong>Country:</strong> ${escapeHtml(recipe.country || "Africa")}${
      recipe.category ? ` · <strong>Category:</strong> ${escapeHtml(recipe.category)}` : ""
    }</p>
    ${
      recipe.history
        ? `<h2>Cultural context</h2><p>${escapeHtml(String(recipe.history).replace(/<[^>]+>/g, " "))}</p>`
        : ""
    }
    <h2>Ingredients</h2>
    <ul>${
      ingredients.length
        ? ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join("")
        : `<li>${escapeHtml(recipe.name)}</li>`
    }</ul>
    <h2>Method</h2>
    <ol>${
      (steps.length ? steps : [`Prepare ${recipe.name} and serve.`])
        .map((s, i) => `<li id="step${i + 1}">${escapeHtml(s)}</li>`)
        .join("")
    }</ol>
    <h2>Keep cooking</h2>
    <ul>
      ${countrySlug ? `<li><a href="/country/${escapeHtml(countrySlug)}">${escapeHtml(recipe.country)} recipes</a></li>` : ""}
      <li><a href="/recipe-index">Full recipe index</a></li>
    </ul>
    <p><a href="${canonical}">View full interactive recipe on LadhaQuest</a></p>
          </article>`;
  html = html.replace(/<article[\s\S]*?<\/article>/i, article);
  return html;
}

const publishedNow = recipes.filter(isPublished);
const neededPublic = new Set(
  resolutions
    .map((r) => (r.target.startsWith("/recipe/") ? r.target.slice("/recipe/".length) : ""))
    .filter(Boolean)
);
let shells = 0;
const publicPairs = [];
for (const recipe of publishedNow) {
  const publicSlug = publicSlugFor(recipe);
  const needsShell =
    toPublish.has(recipe.slug) ||
    (neededPublic.has(publicSlug) &&
      !existsSync(resolve(root, "public/recipe", publicSlug, "index.html")));
  if (!needsShell) continue;
  if (recipe.slug.endsWith("-egypt-mina") && publicSlug !== recipe.slug) {
    publicPairs.push([recipe.slug, publicSlug]);
  }
  const dir = resolve(root, "public/recipe", publicSlug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, "index.html"), buildShell(recipe, publicSlug));
  shells += 1;
}
console.log(`Wrote ${shells} recipe shells`);

function upsertSoft404(pairs) {
  const file = resolve(root, "src/lib/soft404PathRedirects.mjs");
  let src = readFileSync(file, "utf8");
  const map = new Map(SOFT404_PATH_REDIRECTS);
  for (const [from, to] of pairs) map.set(from, to);
  const body = [...map.entries()]
    .map(([from, to]) => `  [${JSON.stringify(from)}, ${JSON.stringify(to)}],`)
    .join("\n");
  src = src.replace(
    /export const SOFT404_PATH_REDIRECTS = \[[\s\S]*?\n\];/,
    `export const SOFT404_PATH_REDIRECTS = [\n${body}\n];`
  );
  for (let i = 0; i < 8; i++) {
    try {
      writeFileSync(file, src);
      return;
    } catch (err) {
      if (i === 7) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 120 * (i + 1));
    }
  }
}

const redirectPairs = [];
for (const row of resolutions) {
  if (!row.target) continue;
  redirectPairs.push([row.from, row.target]);
  const slug = row.slug;
  for (const prefix of ["/dish/", "/story/", "/recipe/"]) {
    const path = `${prefix}${slug}`;
    if (path === row.target) continue;
    redirectPairs.push([path, row.target]);
  }
  if (row.recipeSlug && row.recipeSlug !== slug) {
    for (const prefix of ["/dish/", "/story/", "/recipe/"]) {
      const path = `${prefix}${row.recipeSlug}`;
      if (path !== row.target) redirectPairs.push([path, row.target]);
    }
  }
}
for (const recipe of toPublish.values()) {
  const target = `/recipe/${publicSlugFor(recipe)}`;
  for (const prefix of ["/dish/", "/story/", "/recipe/"]) {
    const path = `${prefix}${recipe.slug}`;
    if (path !== target) redirectPairs.push([path, target]);
  }
}
upsertSoft404(redirectPairs);

for (const [from, to] of redirectPairs) {
  if (!from.startsWith("/dish/") && !from.startsWith("/story/")) continue;
  const kind = from.startsWith("/dish/") ? "dish" : "story";
  const slug = from.slice(kind.length + 2);
  const dir = resolve(root, "public", kind, slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, "index.html"), dishRedirectHtml(to));
}

function patchNginxMap(conf, mapName, pairs) {
  const re = new RegExp(`(map \\$lq_dish_path \\$${mapName} \\{\\n    default "";\\n)([\\s\\S]*?)(\\n\\})`);
  const m = conf.match(re);
  if (!m) throw new Error(`missing map ${mapName}`);
  const existing = new Map();
  for (const line of m[2].split("\n")) {
    const row = line.match(/^\s+(\/\S+)\s+(\/\S+);/);
    if (row) existing.set(row[1], row[2]);
  }
  for (const [from, to] of pairs) existing.set(from, to);
  const lines = [...existing.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([from, to]) => `    ${from}    ${to};`)
    .join("\n");
  return conf.replace(re, `${m[1]}${lines}${m[3]}`);
}

let conf = readFileSync(resolve(root, "nginx.conf"), "utf8");
conf = patchNginxMap(conf, "lq_dish_recipe_redirect", redirectPairs.filter(([from]) => from.startsWith("/dish/") || from.startsWith("/story/")));
writeFileSync(resolve(root, "nginx.conf"), conf);

writeFileSync(
  resolve(root, "tmp/recipe-schema-repair-report.json"),
  JSON.stringify(
    {
      published: [...toPublish.keys()],
      publicPairs,
      unresolved: unresolved.map((r) => r.from),
      redirects: redirectPairs.length,
      shells,
    },
    null,
    2
  )
);
console.log("Repair report written");
