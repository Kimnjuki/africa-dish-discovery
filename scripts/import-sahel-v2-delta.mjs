/**
 * Import Sahel & Central Africa gap-fill pack.
 * Inserts only items not already present (by slug or name+country).
 *
 *   node scripts/import-sahel-central-gap.mjs --dry-run
 *   node scripts/import-sahel-central-gap.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const dryRun = process.argv.includes("--dry-run");
const packPath = resolve(root, "data/sahel-central-gap-v2-delta.json");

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

const env = { ...loadEnv(), ...process.env };
const SUPABASE_URL = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const SUPABASE_KEY = (
  env.SUPABASE_SECRET_KEY ||
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_PUBLISHABLE_KEY ||
  ""
).replace(/^["']|["']$/g, "");

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL / API key");
  process.exit(1);
}

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
};

const report = {
  dryRun,
  started_at: new Date().toISOString(),
  skipped_existing: [],
  dishes: { inserted: 0, skipped: 0, errors: [] },
  recipes: { inserted: 0, skipped: 0, errors: [] },
};

async function api(path, { method = "GET", body, prefer, query } = {}) {
  const qs = query ? `?${query}` : "";
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}${qs}`, {
    method,
    headers: { ...headers, ...(prefer ? { Prefer: prefer } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err = new Error(
      `${method} ${path} -> ${res.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function fetchAll(table, select, extraQuery = "") {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    const query = `select=${encodeURIComponent(select)}${extraQuery ? `&${extraQuery}` : ""}&limit=${pageSize}&offset=${from}`;
    const batch = await api(table, { query });
    if (!Array.isArray(batch)) throw new Error(`Expected array from ${table}`);
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

function norm(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function nameCountryKey(name, country) {
  return `${norm(name)}|${norm(country)}`;
}

function stripUnderscoreKeys(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("_")) continue;
    out[k] = v;
  }
  return out;
}

/** Near-duplicate name tokens for Sahel/Central items already on platform. */
const NAME_ALIASES = {
  // research name -> alternate live names (normalized)
  degue: ["degue", "dègue", "dégué"],
  bissap: ["bissap", "bissap juice", "bissap hibiscus tea"],
  ataya: ["ataya", "attaya", "attaya tea ceremony"],
  "mint tea": ["mint tea", "moroccan mint tea", "thé à la menthe", "the a la menthe"],
  dolo: ["dolo"],
  "palm wine": ["palm wine", "vin de palme", "vinho de palma"],
  "ful medames": ["ful medames", "foul medames"],
  "riz au gras": ["riz au gras"],
  miondo: ["miondo"],
  brochettes: ["brochettes"],
  ngalakh: ["ngalakh"],
  pastels: ["pastels"],
  fataya: ["fataya"],
  firire: ["firire"],
};

const COUNTRIES = [
  "Senegal",
  "Mauritania",
  "Mali",
  "Burkina Faso",
  "Niger",
  "Chad",
  "Sudan",
  "Cameroon",
  "Central African Republic",
  "Equatorial Guinea",
  "Gabon",
  "Republic of the Congo",
  "Democratic Republic of the Congo",
  "Sao Tome and Principe",
];

if (!existsSync(packPath)) {
  console.error(`Pack not found: ${packPath}`);
  process.exit(1);
}

const pack = JSON.parse(readFileSync(packPath, "utf8"));
console.log(`Loaded ${pack.recipes?.length || 0} recipes from pack`);
console.log(`Mode: ${dryRun ? "DRY RUN" : "LIVE INSERT"}`);

const orFilter = COUNTRIES.map((c) => `country.eq.${encodeURIComponent(c)}`).join(",");
const existingRecipes = await fetchAll("recipes", "id,slug,name,country,dish_id", `or=(${orFilter})`);
const existingDishes = await fetchAll("dishes", "id,slug,name,country", `or=(${orFilter})`);

const recipeBySlug = new Map(existingRecipes.filter((r) => r.slug).map((r) => [r.slug, r]));
const recipeByNameCountry = new Map(
  existingRecipes.map((r) => [nameCountryKey(r.name, r.country), r])
);
const dishBySlug = new Map(existingDishes.filter((d) => d.slug).map((d) => [d.slug, d]));
const dishByNameCountry = new Map(
  existingDishes.map((d) => [nameCountryKey(d.name, d.country), d])
);

console.log(`Live recipes in scope: ${existingRecipes.length}`);
console.log(`Live dishes in scope: ${existingDishes.length}`);

function findExistingRecipe(slug, name, country) {
  if (recipeBySlug.has(slug)) return { row: recipeBySlug.get(slug), via: "slug" };
  const nk = nameCountryKey(name, country);
  if (recipeByNameCountry.has(nk)) return { row: recipeByNameCountry.get(nk), via: "name+country" };

  // Exact alias only (same country). Do NOT treat partials as duplicates —
  // gap analysis asks for distinct records when only a related item exists.
  const nName = norm(name);
  const aliases = new Set([nName, ...(NAME_ALIASES[nName] || []).map(norm)]);
  for (const r of existingRecipes) {
    if (norm(r.country) !== norm(country)) continue;
    const rn = norm(r.name);
    if (aliases.has(rn)) return { row: r, via: `alias:${r.slug}` };
  }
  return { row: null, via: null };
}

function findExistingDish(slug, name, country) {
  if (dishBySlug.has(slug)) return dishBySlug.get(slug);
  return dishByNameCountry.get(nameCountryKey(name, country)) || null;
}

const dishIdByPackSlug = new Map();

console.log("\n[1/2] Dishes");
for (const raw of pack.dishes || []) {
  const row = stripUnderscoreKeys(raw);
  const existing = findExistingDish(row.slug, row.name, row.country);
  if (existing) {
    dishIdByPackSlug.set(row.slug, existing.id);
    report.dishes.skipped++;
    continue;
  }
  const payload = {
    name: row.name,
    slug: row.slug,
    country: row.country,
    region: row.region || null,
    continent: row.continent || "Africa",
    summary: row.summary || null,
    original_name_native: row.original_name_native || null,
    cultural_significance: row.cultural_significance || null,
    cultural_sources: row.cultural_sources || [],
  };
  try {
    if (!dryRun) {
      const created = await api("dishes", {
        method: "POST",
        body: payload,
        prefer: "return=representation",
      });
      const d = created[0];
      dishBySlug.set(d.slug, d);
      dishByNameCountry.set(nameCountryKey(d.name, d.country), d);
      dishIdByPackSlug.set(row.slug, d.id);
    } else {
      dishIdByPackSlug.set(row.slug, `dry-${row.slug}`);
    }
    report.dishes.inserted++;
  } catch (err) {
    report.dishes.errors.push(`${row.slug}: ${err.message}`);
  }
}
console.log(
  `  inserted=${report.dishes.inserted} skipped=${report.dishes.skipped} errors=${report.dishes.errors.length}`
);

console.log("\n[2/2] Recipes");
for (const raw of pack.recipes || []) {
  const extra = raw._extra || {};
  const row = stripUnderscoreKeys(raw);
  const existing = findExistingRecipe(row.slug, row.name, row.country);
  if (existing.row) {
    report.recipes.skipped++;
    report.skipped_existing.push({
      pack_slug: row.slug,
      live_slug: existing.row.slug,
      via: existing.via,
      source_id: raw._source_id,
    });
    continue;
  }

  const tags = Array.isArray(row.tags) ? [...row.tags] : [];
  for (const name of extra.local_names || []) {
    if (name && !tags.includes(name)) tags.push(name);
  }

  const dishId = dishIdByPackSlug.get(row.dish_slug || row.slug);
  const payload = {
    name: row.name,
    slug: row.slug,
    country: row.country,
    continent: row.continent || "Africa",
    cuisine_type: row.cuisine_type || row.country,
    category: row.category || null,
    summary: row.summary || null,
    brief_description: row.brief_description || row.summary || null,
    ingredients: row.ingredients?.length ? row.ingredients : [{ name: "salt", quantity: "to taste" }],
    steps: row.steps?.length
      ? row.steps
      : [{ step: 1, instruction: "Prepare according to local tradition." }],
    prep_time: row.prep_time_minutes ?? null,
    cook_time: row.cook_time_minutes ?? null,
    prep_time_minutes: row.prep_time_minutes ?? null,
    cook_time_minutes: row.cook_time_minutes ?? null,
    servings: row.servings ?? null,
    difficulty: row.difficulty || null,
    tags,
    is_african: true,
    is_verified_authentic: false,
    dietary_tags: row.dietary_tags || [],
    occasion_tags: row.occasion_tags || [],
    allergen_tags: row.allergen_tags || [],
    history: row.history || null,
    history_sources: row.history_sources || [],
    item_type: row.item_type === "drink" ? "drink" : "dish",
    safety_notes: row.safety_notes || null,
    verification_status: row.verification_status || "unverified_secondary_source",
    dish_id: dishId && !String(dishId).startsWith("dry-") ? dishId : null,
  };

  try {
    if (!dryRun) {
      const created = await api("recipes", {
        method: "POST",
        body: payload,
        prefer: "return=representation",
      });
      const r = created[0];
      recipeBySlug.set(r.slug, r);
      recipeByNameCountry.set(nameCountryKey(r.name, r.country), r);
      existingRecipes.push(r);
    }
    report.recipes.inserted++;
  } catch (err) {
    report.recipes.errors.push(`${row.slug}: ${err.message}`);
  }
}
console.log(
  `  inserted=${report.recipes.inserted} skipped=${report.recipes.skipped} errors=${report.recipes.errors.length}`
);

report.finished_at = new Date().toISOString();
const outDir = resolve(root, "tmp");
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, `sahel-v2-delta-import-${dryRun ? "dry" : "live"}.json`);
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(`\nReport: ${outPath}`);
if (report.recipes.errors.length) {
  console.log("Recipe errors:");
  for (const e of report.recipes.errors.slice(0, 20)) console.log(" ", e);
}
if (report.dishes.errors.length) {
  console.log("Dish errors:");
  for (const e of report.dishes.errors.slice(0, 20)) console.log(" ", e);
}
