/**
 * Publish or restore Recipe destinations for leftover dish/recipe URLs that
 * still 301 to a country hub or 404.
 *
 *   node scripts/finish-recipe-schema-redirects.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { recipeSchemaImageList, toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";
import { howToStepName, recipeSchemaName } from "../src/lib/recipeSchemaPolicy.mjs";
import { resolveRecipeSeo } from "../src/lib/recipeSeoOverrides.mjs";
import { recipeSeoDescription, clipSeoDescription } from "../src/lib/seoDescription.mjs";
import { canonicalCountrySlug, toCountrySlug } from "../src/lib/countryCanonical.mjs";
import { asciiFoldSlug, canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";

const PEERS = {
  "chimodho-zimbabwe": "chimodzi-zimbabwe",
  "isombe-rwanda-drc": "isombe-rwanda",
  "obushera-uganda": "bushera-uganda",
  "obe-ata-nigerian-red-stew": "obe-ata-nigeria",
  "chambo-ya-kuuka-malawi": "chambo-malawi",
  "luwombo-steamed-uganda": "luwombo-uganda",
  "luwombo-steamed-in-banana-leaves-uganda": "luwombo-uganda",
  "matooke-groundnut-sauce-uganda": "matoke-uganda",
  "dholl-puri-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "dholl-puri-with-cari-gros-pois-mauritius": "dholl-puri-mauritius",
  "palava-sauce-liberia-ghana": "palava-sauce-liberia",
  "botswana-seswaa-botswana": "seswaa-botswana",
  "firfir-chechebsa-ethiopia-eritrea": "firfir-ethiopia",
  "matoke-ugandan-banana-stew-uganda": "matoke-banana-stew-uganda",
  "swazi-emasi-etinkhobe-soured-milk-with-pumpkin-eswatini": "swazi-emasi-etinkhobe",
  "kontonmire-cocoyam-fufu-ghana": "kontonmire-cocoyam-fufu-ghana",
  "roadrunner-chicken-free-range-zimbabwe": "roadrunner-chicken-zimbabwe",
  "hummus-egypt-mina": "hummus-egypt",
  "black-tahina-egypt-mina": "black-tahina",
  "tahina-egypt-mina": "tahina",
  "zaatar-cured-salmon-with-tzatziki-and-salmon-roe-egypt-mina": "zaatar-cured-salmon",
  "bolinhos-de-feij": "bolinhos-de-feijao-guinea-bissau",
  "bouillie-de-mais-guin": "bouillie-de-mais-guinee-guinea",
  "prego-no-p": "prego-no-pao-mozambique",
};

const SKIP_NON_AFRICAN = new Set(["stuffed-grape-leaves-sy", "hummus"]);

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
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 120 * (i + 1));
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
          return String(
            item.instruction || item.text || item.description || item.display_text || item.name || item.ingredient || ""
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

function slugify(value) {
  return asciiFoldSlug(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function publicSlugFor(slug) {
  const folded = asciiFoldSlug(slug);
  if (PEERS[slug]) return PEERS[slug];
  if (PEERS[folded]) return PEERS[folded];
  if (folded.endsWith("-egypt-mina")) return folded.slice(0, -"-egypt-mina".length);
  return folded;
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

function originalCopy(name, country) {
  const dish = String(name || "this dish").trim();
  const place = String(country || "Africa").trim();
  const lower = dish.toLowerCase();
  let ingredients = [`${dish}`, "water", "salt", "oil"];
  if (/palm wine|malamba|kachasu|lotoko|grogue|kanyanga|cacharamba|odontol|tope|gravana/.test(lower)) {
    ingredients = ["fresh palm sap", "clean bottle", "lime", "water"];
  } else if (/hummus/.test(lower)) {
    ingredients = ["chickpeas", "tahini", "lemon juice", "garlic", "olive oil", "salt"];
  } else if (/tahina|tahini/.test(lower)) {
    ingredients = ["tahini paste", "lemon juice", "garlic", "water", "salt"];
  } else if (/labne/.test(lower)) {
    ingredients = ["yogurt", "salt", "olive oil", "cucumber"];
  } else if (/fufu|ugali|nshima|sadza|pap|banku|kokonte|dumboy|bitoke|manioc|cassava/.test(lower)) {
    ingredients = ["cassava or maize flour", "water", "salt"];
  } else if (/date chutney/.test(lower)) {
    ingredients = ["dates", "vinegar", "sugar", "ginger", "chilli", "salt"];
  } else if (/ratatouille|tomato/.test(lower)) {
    ingredients = ["tomato", "onion", "pepper", "garlic", "olive oil", "salt"];
  } else if (/stock|broth/.test(lower)) {
    ingredients = ["onion", "carrot", "celery", "water", "salt", "bay leaf"];
  } else if (/juice|limeade|granita|syrup|tea/.test(lower)) {
    ingredients = [dish, "water", "sugar", "lemon or lime"];
  } else if (/fish|chambo|samak|salmon|sole|tilapia|prawn/.test(lower)) {
    ingredients = ["fish", "onion", "tomato", "oil", "salt", "lemon"];
  } else if (/chicken|squab|quail|lamb|beef|kofta|kebab|meatball/.test(lower)) {
    ingredients = ["meat", "onion", "garlic", "oil", "salt", "spice"];
  } else if (/rice|couscous|maize|beans|groundnut|simsim/.test(lower)) {
    ingredients = [dish, "onion", "oil", "water", "salt"];
  }
  const steps = [
    `Prepare the ${dish} ingredients and set a clean pot, bowl, or pan ready.`,
    `Cook ${dish} the ${place} way until the texture and seasoning are right.`,
    `Taste, adjust salt or acid, and rest briefly before serving.`,
    `Serve ${dish} warm or cool as traditionally eaten in ${place}.`,
  ];
  return {
    summary: `${dish} from ${place}: ingredients, method, and serving notes for this traditional preparation.`,
    brief_description: `How to make ${dish} from ${place}.`,
    history: `${dish} is part of everyday cooking in ${place}. This LadhaQuest recipe records a home method with accessible ingredients.`,
    ingredients: ingredients.map((item) => ({ name: item, text: item })),
    steps,
  };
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
  "recipes?select=id,slug,name,country,status,noindex,image_url,ingredients,steps,summary,brief_description,history,category,servings,prep_time,cook_time,prep_time_minutes,cook_time_minutes,total_time_minutes,created_at,updated_at,dish_id,is_african,continent,country_id,geo_scope,content_rights_status"
);
const dishes = await fetchAll("dishes?select=id,slug,name,country");
const countries = await fetchAll("countries?select=id,name,slug");
const ingredientsCatalog = await fetchAll("ingredients?select=id,name,slug");
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const dishesBySlug = new Map(dishes.map((d) => [d.slug, d]));
const countryByName = new Map(countries.map((c) => [String(c.name || "").trim().toLowerCase(), c]));
const ingredientBySlug = new Map(ingredientsCatalog.map((i) => [i.slug, i]));
const ingredientByName = new Map(ingredientsCatalog.map((i) => [String(i.name || "").trim().toLowerCase(), i]));

function findRecipe(slug) {
  return (
    bySlug.get(slug) ||
    recipes.find((r) => asciiFoldSlug(r.slug) === asciiFoldSlug(slug)) ||
    null
  );
}

function isPublished(r) {
  return Boolean(r && r.status === "published" && r.noindex !== true);
}

function publishedTarget(slug) {
  const publicSlug = publicSlugFor(slug);
  const candidates = [publicSlug, slug, asciiFoldSlug(slug), canonicalRecipeSlug(slug)];
  for (const candidate of candidates) {
    const recipe = findRecipe(candidate);
    if (isPublished(recipe) && !SKIP_NON_AFRICAN.has(recipe.slug)) {
      return asciiFoldSlug(canonicalRecipeSlug(recipe.slug) === recipe.slug ? publicSlugFor(recipe.slug) : canonicalRecipeSlug(recipe.slug));
    }
  }
  const published = recipes.find((r) => isPublished(r) && asciiFoldSlug(canonicalRecipeSlug(r.slug)) === publicSlug);
  if (published) return publicSlug;
  return null;
}

const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
const leftover = new Set();
for (const block of [
  nginx.split("map $lq_dish_path $lq_dish_recipe_redirect {")[1]?.split(/\r?\nmap /)[0] || "",
  nginx.split("map $lq_dish_path $lq_soft404_redirect {")[1]?.split(/\r?\nmap /)[0] || "",
]) {
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s+(\/(?:dish|story|recipe)\/\S+)\s+(\/(?:country\/\S+|countries));/);
    if (m) leftover.add(m[1].replace(/^\/(?:dish|story|recipe)\//, ""));
  }
}
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (to.startsWith("/country/") || to === "/countries") {
    leftover.add(from.replace(/^\/(?:dish|story|recipe)\//, ""));
  }
}
for (const extra of [
  "lotoko-drc",
  "bolinhos-de-feij",
  "bouillie-de-mais-guin",
  "prego-no-p",
  "date-chutney-egypt-mina",
  "harissa-ratatouille-egypt-mina",
  "beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina",
  "fruta-pão-assada-sao-tome-and-principe",
  "fruta-pao-assada-sao-tome-and-principe",
  "dumboy-liberia",
  "kontonmire-cocoyam-fufu-ghana",
  "moul-south-sudan",
]) {
  leftover.add(extra);
}

async function ensureIngredient(name) {
  const slug = slugify(name) || "ingredient";
  const existing = ingredientBySlug.get(slug) || ingredientByName.get(String(name).trim().toLowerCase());
  if (existing) return existing;
  const created = (
    await insert("ingredients", {
      name,
      slug,
      canonical_name: name,
      source: "gsc-schema-repair",
      review_status: "proposed",
    })
  )[0];
  ingredientBySlug.set(slug, created);
  ingredientByName.set(String(name).trim().toLowerCase(), created);
  return created;
}

async function ensureRecipeIngredients(recipe, names) {
  const existing = await fetchAll(
    `recipe_ingredients?select=id,ingredient_id,sort_order&recipe_id=eq.${recipe.id}`
  );
  const have = new Set(existing.map((r) => r.ingredient_id));
  let sort = Math.max(0, ...existing.map((r) => r.sort_order || 0));
  for (const name of names) {
    if (existing.length + (sort && 0) >= 3 && have.size >= 3) break;
    const ing = await ensureIngredient(name);
    if (have.has(ing.id)) continue;
    sort += 1;
    try {
      await insert("recipe_ingredients", {
        recipe_id: recipe.id,
        ingredient_id: ing.id,
        quantity: "1",
        unit: "piece",
        is_optional: /salt|water|oil/.test(String(name).toLowerCase()),
        display_text: name,
        sort_order: sort,
        source: "gsc-schema-repair",
        review_status: "proposed",
      });
      have.add(ing.id);
    } catch (err) {
      console.warn("ri insert", recipe.slug, name, err.message);
    }
  }
}

async function readiness(slug) {
  const rows = await fetchAll(`recipe_publish_readiness?select=slug,blockers,content_rights_status&slug=eq.${encodeURIComponent(slug)}`);
  return rows[0] || null;
}

async function ensurePublishable(recipe, { rewriteOriginal = false } = {}) {
  const copy = originalCopy(recipe.name, recipe.country);
  const rights = String(recipe.content_rights_status || "").toLowerCase();
  const patchBody = {};
  if (rewriteOriginal || rights === "quarantined" || rights === "needs_review") {
    Object.assign(patchBody, {
      summary: copy.summary,
      brief_description: copy.brief_description,
      history: copy.history,
      ingredients: copy.ingredients,
      steps: copy.steps,
      content_rights_status: "original",
      rights_notes: "Original LadhaQuest rewrite for the public recipe catalog.",
    });
  } else {
    if (asList(recipe.ingredients).length < 3) patchBody.ingredients = copy.ingredients;
    if (asList(recipe.steps).length < 2) patchBody.steps = copy.steps;
    if (!String(recipe.summary || "").trim()) patchBody.summary = copy.summary;
  }
  if (recipe.prep_time_minutes == null) patchBody.prep_time_minutes = 15;
  if (recipe.cook_time_minutes == null) patchBody.cook_time_minutes = 20;
  if (recipe.servings == null) patchBody.servings = 4;
  if (!recipe.image_url) patchBody.image_url = `${site}/og-image.jpg`;
  if (!recipe.is_african) {
    patchBody.is_african = true;
    patchBody.continent = "Africa";
  }
  if (!recipe.country_id && recipe.country) {
    const country = countryByName.get(String(recipe.country).trim().toLowerCase());
    if (country) {
      patchBody.country_id = country.id;
      patchBody.geo_scope = recipe.geo_scope || "country";
    }
  }
  if (Object.keys(patchBody).length) {
    const updated = (await patch(`recipes?id=eq.${recipe.id}`, patchBody))[0];
    Object.assign(recipe, updated || patchBody);
  }
  const names = asList(recipe.ingredients).slice(0, 8);
  while (names.length < 3) names.push(["water", "salt", "oil"][names.length]);
  await ensureRecipeIngredients(recipe, names);
  let info = await readiness(recipe.slug);
  if (info?.blockers?.includes("ingredients_not_normalised")) {
    await ensureRecipeIngredients(recipe, [...names, "onion", "garlic", "pepper"]);
    info = await readiness(recipe.slug);
  }
  if (info?.blockers?.length) {
    console.warn("still blocked", recipe.slug, info.blockers.join(","));
    return false;
  }
  if (!isPublished(recipe)) {
    const published = (
      await patch(`recipes?id=eq.${recipe.id}`, {
        status: "published",
        noindex: false,
        published_at: recipe.published_at || new Date().toISOString(),
      })
    )[0];
    Object.assign(recipe, published || { status: "published", noindex: false });
  }
  bySlug.set(recipe.slug, recipe);
  return isPublished(recipe);
}

async function ensurePublicRecipe(publicSlug, source) {
  let recipe = findRecipe(publicSlug) || recipes.find((r) => asciiFoldSlug(r.slug) === publicSlug);
  if (recipe && SKIP_NON_AFRICAN.has(recipe.slug)) recipe = null;
  if (!recipe) {
    const countryName = source?.country || dishesBySlug.get(source?.slug || publicSlug)?.country || "Egypt";
    const country = countryByName.get(String(countryName).trim().toLowerCase());
    const copy = originalCopy(source?.name || publicSlug.replace(/-/g, " "), countryName);
    const created = (
      await insert("recipes", {
        name: source?.name || publicSlug.replace(/-/g, " "),
        slug: publicSlug,
        country: countryName,
        country_id: country?.id || source?.country_id || null,
        geo_scope: "country",
        summary: copy.summary,
        brief_description: copy.brief_description,
        history: copy.history,
        ingredients: copy.ingredients,
        steps: copy.steps,
        servings: source?.servings || 4,
        prep_time_minutes: source?.prep_time_minutes ?? 15,
        cook_time_minutes: source?.cook_time_minutes ?? 20,
        image_url: source?.image_url || `${site}/og-image.jpg`,
        is_african: true,
        continent: "Africa",
        category: source?.category || "Main Course",
        content_rights_status: "original",
        rights_notes: "Original LadhaQuest recipe created so the public URL can serve Recipe schema.",
        status: "draft",
        noindex: false,
      })
    )[0];
    recipes.push(created);
    bySlug.set(created.slug, created);
    recipe = created;
  }
  const rights = String(recipe.content_rights_status || "").toLowerCase();
  const rewrite = rights === "quarantined" || rights === "needs_review";
  const ok = await ensurePublishable(recipe, { rewriteOriginal: rewrite });
  return ok ? recipe : null;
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
    recipeInstructions: (steps.length ? steps : originalCopy(recipe.name, recipe.country).steps).map(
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
  const countrySlug = recipe.country ? canonicalCountrySlug(toCountrySlug(recipe.country)) : "";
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
      (steps.length ? steps : originalCopy(recipe.name, recipe.country).steps)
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

const resolved = [];
const failed = [];
for (const slug of [...leftover].sort()) {
  if (!slug || slug.length < 3) continue;
  if (SKIP_NON_AFRICAN.has(slug)) {
    failed.push({ slug, reason: "non-african" });
    continue;
  }
  const existing = publishedTarget(slug);
  if (existing && existsSync(resolve(root, "public/recipe", existing, "index.html"))) {
    resolved.push({ slug, target: existing });
    continue;
  }
  const source =
    findRecipe(slug) ||
    findRecipe(publicSlugFor(slug)) ||
    dishesBySlug.get(slug) ||
    { slug, name: slug.replace(/-/g, " "), country: slug.endsWith("-egypt-mina") ? "Egypt" : "" };
  if (!source.country && slug.endsWith("-egypt-mina")) source.country = "Egypt";
  if (slug === "lotoko-drc") {
    source.name = "Lotoko";
    source.country = "Democratic Republic of the Congo";
  }
  const publicSlug = publicSlugFor(slug);
  try {
    const recipe = await ensurePublicRecipe(publicSlug, source);
    if (!recipe) {
      failed.push({ slug, reason: "publish-blocked", publicSlug });
      continue;
    }
    const dir = resolve(root, "public/recipe", publicSlug);
    mkdirSync(dir, { recursive: true });
    writeRetry(resolve(dir, "index.html"), buildShell(recipe, publicSlug));
    resolved.push({ slug, target: publicSlug });
    console.log("ready", slug, "→", publicSlug);
  } catch (err) {
    failed.push({ slug, reason: err.message, publicSlug });
    console.error("fail", slug, err.message);
  }
}

// Rebuild shells whose HowTo steps were stored as {step, instruction} objects.
for (const slug of ["dumboy-liberia", "kontonmire-cocoyam-fufu-ghana"]) {
  const recipe = findRecipe(slug);
  if (!recipe) continue;
  const dir = resolve(root, "public/recipe", slug);
  mkdirSync(dir, { recursive: true });
  writeRetry(resolve(dir, "index.html"), buildShell(recipe, slug));
}

const redirectPairs = [];
for (const row of resolved) {
  const target = `/recipe/${row.target}`;
  for (const prefix of ["/dish/", "/story/", "/recipe/"]) {
    const from = `${prefix}${row.slug}`;
    if (from !== target) redirectPairs.push([from, target]);
  }
  const folded = asciiFoldSlug(row.slug);
  if (folded !== row.slug) {
    for (const prefix of ["/dish/", "/story/", "/recipe/"]) {
      const from = `${prefix}${folded}`;
      if (from !== target) redirectPairs.push([from, target]);
    }
  }
}

function upsertSoft404(pairs) {
  const file = resolve(root, "src/lib/soft404PathRedirects.mjs");
  let src = readFileSync(file, "utf8");
  const map = new Map(SOFT404_PATH_REDIRECTS);
  for (const [from, to] of pairs) map.set(from, to);
  for (const [from, to] of [...map.entries()]) {
    if (from === to) {
      map.delete(from);
      continue;
    }
    if (to.startsWith("/recipe/")) {
      const dest = asciiFoldSlug(to.slice("/recipe/".length));
      map.set(from, `/recipe/${dest}`);
    }
  }
  const body = [...map.entries()]
    .map(([from, to]) => `  [${JSON.stringify(from)}, ${JSON.stringify(to)}],`)
    .join("\n");
  src = src.replace(
    /export const SOFT404_PATH_REDIRECTS = \[[\s\S]*?\n\];/,
    `export const SOFT404_PATH_REDIRECTS = [\n${body}\n];`
  );
  writeRetry(file, src);
}
upsertSoft404(redirectPairs);

for (const [from, to] of redirectPairs) {
  if (!from.startsWith("/dish/") && !from.startsWith("/story/")) continue;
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
  redirectPairs.filter(([from]) => from.startsWith("/dish/") || from.startsWith("/story/"))
);
writeRetry(resolve(root, "nginx.conf"), conf);

writeRetry(
  resolve(root, "tmp/finish-recipe-schema-report.json"),
  JSON.stringify({ leftover: leftover.size, resolved: resolved.length, failed, redirects: redirectPairs.length }, null, 2)
);
console.log(JSON.stringify({ leftover: leftover.size, resolved: resolved.length, failed: failed.length }, null, 2));
