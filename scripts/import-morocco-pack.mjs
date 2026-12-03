/**
 * Upsert Morocco content pack into LadhaQuest Supabase.
 *
 * Usage:
 *   node scripts/import-morocco-pack.mjs --dry-run
 *   node scripts/import-morocco-pack.mjs
 *
 * Pack: data/morocco-content-pack-2026-12-03.json
 * Strips keys starting with "_" before insert.
 * Merges _extra.local_names into recipes.tags (live DB has no recipes.local_names).
 * Upserts by slug; recipe_ingredients are delete+reinsert per recipe.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const dryRun = process.argv.includes("--dry-run");
const packPath = resolve(root, "data/morocco-content-pack-2026-12-03.json");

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
const SUPABASE_URL = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const SUPABASE_KEY =
  env.SUPABASE_SECRET_KEY ||
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_PUBLISHABLE_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY;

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
  regions: { upserted: 0 },
  ingredients: { inserted: 0, updated: 0, skipped: 0 },
  ingredient_aliases: { inserted: 0, skipped: 0, errors: [] },
  dishes: { inserted: 0, updated: 0, errors: [] },
  recipes: { inserted: 0, updated: 0, errors: [] },
  recipe_ingredients: { deleted: 0, inserted: 0, missing_ingredient: [], missing_recipe: [] },
  ingredient_substitutions: { inserted: 0, skipped: 0, errors: [] },
  existing_enriched: [],
};

function stripUnderscoreKeys(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("_")) continue;
    out[k] = v;
  }
  return out;
}

async function api(path, { method = "GET", body, prefer, query } = {}) {
  const qs = query ? `?${query}` : "";
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}${qs}`, {
    method,
    headers: {
      ...headers,
      ...(prefer ? { Prefer: prefer } : {}),
    },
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
    const err = new Error(`${method} ${path} -> ${res.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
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
    if (!Array.isArray(batch)) throw new Error(`Expected array from ${table}: ${JSON.stringify(batch)}`);
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

function num(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const pack = JSON.parse(readFileSync(packPath, "utf8"));
console.log(`Loaded pack: ${packPath}`);
console.log(`Mode: ${dryRun ? "DRY RUN" : "LIVE UPSERT"}`);
console.log({
  dishes: pack.dishes?.length,
  recipes: pack.recipes?.length,
  ingredients: pack.ingredients?.length,
  recipe_ingredients: pack.recipe_ingredients?.length,
  aliases: pack.ingredient_aliases?.length,
  substitutions: pack.ingredient_substitutions?.length,
});

/** Pack slug -> existing DB slug when names diverge but content should enrich in place. */
const DISH_SLUG_ALIASES = {
  "moroccan-mint-tea": "moroccan-mint-tea-morocco",
  "moroccan-harira-soup": "moroccan-harira-soup-morocco",
  "mechoui-morocco": "mechoui",
  "seffa-morocco": "seffa",
  "trid-morocco": "trid",
  "hssoua-morocco": "hssoua",
  "harcha-morocco": "harcha",
  "khobz-morocco": "khobz",
  "batbout-morocco": "batbout",
  "chebakia-morocco": "chebakia",
  "sellou-morocco": "sellou",
  "preserved-lemons-morocco": "preserved-lemons",
  "tagine-morocco": "tagine-morocco",
  "couscous-morocco": "couscous-morocco",
};
const RECIPE_SLUG_ALIASES = {
  "tagine-morocco": "tagine",
  "moroccan-mint-tea": "moroccan-mint-tea",
  "moroccan-harira-soup": "moroccan-harira-soup",
  "couscous-morocco": "couscous-morocco",
  "mechoui-morocco": "mechoui",
  "seffa-morocco": "seffa",
  "trid-morocco": "trid",
  "hssoua-morocco": "hssoua",
  "harcha-morocco": "harcha",
  "khobz-morocco": "khobz",
  "batbout-morocco": "batbout",
  "chebakia-morocco": "chebakia",
  "sellou-morocco": "sellou",
  "preserved-lemons-morocco": "preserved-lemons",
};

function slugCandidates(packSlug, aliases) {
  const out = [];
  const push = (s) => {
    if (s && !out.includes(s)) out.push(s);
  };
  push(packSlug);
  if (aliases[packSlug]) push(aliases[packSlug]);
  if (packSlug.endsWith("-morocco")) {
    const base = packSlug.slice(0, -"-morocco".length);
    push(base);
    push(`${base}-morocco`);
    push(`moroccan-${base}`);
    push(`moroccan-${base}-morocco`);
  }
  return out;
}

function resolveExisting(map, packSlug, aliases) {
  for (const cand of slugCandidates(packSlug, aliases)) {
    if (map.has(cand)) return { row: map.get(cand), resolvedSlug: cand };
  }
  return { row: null, resolvedSlug: packSlug };
}

function nameCountryKey(name, country) {
  return `${String(name || "")
    .trim()
    .toLowerCase()}|${String(country || "Morocco")
    .trim()
    .toLowerCase()}`;
}

// ─── 1. Regions ───────────────────────────────────────────────────────────────
console.log("\n[1/7] Regions");
let regionId = null;
const existingRegions = await fetchAll("regions", "id,name", "name=eq.North%20Africa");
if (existingRegions.length) {
  regionId = existingRegions[0].id;
  console.log(`  exists: North Africa (${regionId})`);
} else if (!dryRun) {
  const created = await api("regions", {
    method: "POST",
    body: { name: "North Africa" },
    prefer: "return=representation",
  });
  regionId = created[0].id;
  report.regions.upserted = 1;
  console.log(`  inserted: North Africa (${regionId})`);
} else {
  report.regions.upserted = 1;
  console.log("  would insert: North Africa");
}

// ─── 2. Ingredients ───────────────────────────────────────────────────────────
console.log("\n[2/7] Ingredients");
const existingIngredients = await fetchAll("ingredients", "id,slug,name");
const ingredientBySlug = new Map(existingIngredients.filter((r) => r.slug).map((r) => [r.slug, r]));

for (const raw of pack.ingredients || []) {
  const row = stripUnderscoreKeys(raw);
  const payload = {
    name: row.name,
    slug: row.slug,
    canonical_name: row.canonical_name || row.name,
    category: row.category || null,
    food_group: row.food_group || row.category || null,
    review_status: row.review_status || "proposed",
    source: row.source || "claude-draft-morocco-2026-12-03",
  };
  const existing = ingredientBySlug.get(row.slug);
  if (existing) {
    if (!dryRun) {
      await api("ingredients", {
        method: "PATCH",
        query: `id=eq.${existing.id}`,
        body: {
          canonical_name: payload.canonical_name,
          category: payload.category,
          food_group: payload.food_group,
          // keep review_status if already reviewed
        },
        prefer: "return=minimal",
      });
    }
    report.ingredients.updated++;
  } else {
    if (!dryRun) {
      const created = await api("ingredients", {
        method: "POST",
        body: payload,
        prefer: "return=representation",
      });
      ingredientBySlug.set(row.slug, created[0]);
    } else {
      ingredientBySlug.set(row.slug, { id: `dry-${row.slug}`, slug: row.slug, name: row.name });
    }
    report.ingredients.inserted++;
  }
}
console.log(`  inserted=${report.ingredients.inserted} updated=${report.ingredients.updated}`);

// ─── 3. Ingredient aliases ────────────────────────────────────────────────────
console.log("\n[3/7] Ingredient aliases");
const existingAliases = await fetchAll(
  "ingredient_aliases",
  "id,ingredient_id,alias_normalized,language,country_code"
);
// Live unique is (alias_normalized, language, country_code) — not per ingredient.
const aliasKey = (r) => `${r.alias_normalized}|${r.language}|${r.country_code}`;
const aliasSet = new Set(existingAliases.map(aliasKey));

for (const raw of pack.ingredient_aliases || []) {
  const row = stripUnderscoreKeys(raw);
  const ing = ingredientBySlug.get(row.ingredient_slug);
  if (!ing) {
    report.ingredient_aliases.errors.push(`missing ingredient ${row.ingredient_slug}`);
    continue;
  }
  const payload = {
    ingredient_id: ing.id,
    alias: row.alias,
    alias_normalized: row.alias_normalized || row.alias.toLowerCase(),
    language: row.language || "ary",
    country_code: row.country_code || "MA",
    region: row.region ?? null,
    is_primary_local_name: !!row.is_primary_local_name,
    match_confidence: num(row.match_confidence) ?? 0.6,
    is_ambiguous: !!row.is_ambiguous,
    source: row.source || "claude-draft-morocco",
    licence: row.licence ?? null,
    review_status: row.review_status || "proposed",
  };
  const key = aliasKey(payload);
  if (aliasSet.has(key)) {
    report.ingredient_aliases.skipped++;
    continue;
  }
  if (!dryRun) {
    try {
      await api("ingredient_aliases", {
        method: "POST",
        body: payload,
        prefer: "return=minimal",
      });
      aliasSet.add(key);
      report.ingredient_aliases.inserted++;
    } catch (err) {
      report.ingredient_aliases.errors.push(`${row.alias}: ${err.message}`);
    }
  } else {
    aliasSet.add(key);
    report.ingredient_aliases.inserted++;
  }
}
console.log(
  `  inserted=${report.ingredient_aliases.inserted} skipped=${report.ingredient_aliases.skipped} errors=${report.ingredient_aliases.errors.length}`
);

// ─── 4. Dishes ────────────────────────────────────────────────────────────────
console.log("\n[4/7] Dishes");
const existingDishes = await fetchAll("dishes", "id,slug,name,country");
const dishBySlug = new Map(existingDishes.filter((d) => d.slug).map((d) => [d.slug, d]));
const dishByNameCountry = new Map(
  existingDishes.map((d) => [nameCountryKey(d.name, d.country), d])
);

function findExistingDish(packSlug, packName, packCountry) {
  const bySlug = resolveExisting(dishBySlug, packSlug, DISH_SLUG_ALIASES);
  if (bySlug.row) return bySlug;
  const nk = nameCountryKey(packName, packCountry);
  if (dishByNameCountry.has(nk)) {
    const row = dishByNameCountry.get(nk);
    return { row, resolvedSlug: row.slug || packSlug };
  }
  // Also try short name without "Moroccan " prefix
  const short = String(packName || "").replace(/^Moroccan\s+/i, "").trim();
  if (short && short !== packName) {
    const nk2 = nameCountryKey(short, packCountry);
    if (dishByNameCountry.has(nk2)) {
      const row = dishByNameCountry.get(nk2);
      return { row, resolvedSlug: row.slug || packSlug };
    }
  }
  return { row: null, resolvedSlug: packSlug };
}

for (const raw of pack.dishes || []) {
  const row = stripUnderscoreKeys(raw);
  const payload = {
    name: row.name,
    slug: row.slug,
    country: row.country || "Morocco",
    continent: row.continent || "Africa",
    region: row.region || "North Africa",
    summary: row.summary || null,
    cultural_significance: row.cultural_significance || null,
    original_name_native: row.original_name_native || null,
    phonetic_spelling: row.phonetic_spelling || null,
    primary_tribe_ethnicity: row.primary_tribe_ethnicity || null,
    cultural_sources: row.cultural_sources || [],
  };
  const { row: existing, resolvedSlug } = findExistingDish(
    row.slug,
    row.name,
    row.country || "Morocco"
  );
  try {
    if (existing) {
      // Content-only enrich: never change live name/slug (unique constraints + stable URLs).
      const patch = {
        continent: payload.continent,
        region: payload.region,
        summary: payload.summary,
        cultural_significance: payload.cultural_significance,
        original_name_native: payload.original_name_native,
        phonetic_spelling: payload.phonetic_spelling,
        primary_tribe_ethnicity: payload.primary_tribe_ethnicity,
        cultural_sources: payload.cultural_sources,
      };
      if (!dryRun) {
        await api("dishes", {
          method: "PATCH",
          query: `id=eq.${existing.id}`,
          body: patch,
          prefer: "return=minimal",
        });
      }
      dishBySlug.set(row.slug, existing);
      if (existing.slug) dishBySlug.set(existing.slug, existing);
      report.dishes.updated++;
      report.existing_enriched.push(
        resolvedSlug === row.slug ? `dish:${row.slug}` : `dish:${row.slug}->${resolvedSlug}`
      );
    } else {
      if (!dryRun) {
        const created = await api("dishes", {
          method: "POST",
          body: payload,
          prefer: "return=representation",
        });
        dishBySlug.set(row.slug, created[0]);
        dishByNameCountry.set(nameCountryKey(created[0].name, created[0].country), created[0]);
      } else {
        const dry = { id: `dry-${row.slug}`, slug: row.slug, name: row.name, country: payload.country };
        dishBySlug.set(row.slug, dry);
        dishByNameCountry.set(nameCountryKey(row.name, payload.country), dry);
      }
      report.dishes.inserted++;
    }
  } catch (err) {
    // Race / missed name match: try enrich by name+country then give up.
    const nk = nameCountryKey(row.name, row.country || "Morocco");
    const byName = dishByNameCountry.get(nk);
    if (byName && !dryRun) {
      try {
        await api("dishes", {
          method: "PATCH",
          query: `id=eq.${byName.id}`,
          body: {
            summary: payload.summary,
            cultural_significance: payload.cultural_significance,
            original_name_native: payload.original_name_native,
            phonetic_spelling: payload.phonetic_spelling,
            primary_tribe_ethnicity: payload.primary_tribe_ethnicity,
            cultural_sources: payload.cultural_sources,
          },
          prefer: "return=minimal",
        });
        dishBySlug.set(row.slug, byName);
        report.dishes.updated++;
        report.existing_enriched.push(`dish:${row.slug}->name:${byName.slug}`);
        continue;
      } catch (err2) {
        report.dishes.errors.push(`${row.slug}: ${err2.message}`);
        continue;
      }
    }
    report.dishes.errors.push(`${row.slug}: ${err.message}`);
  }
}
console.log(`  inserted=${report.dishes.inserted} updated=${report.dishes.updated} errors=${report.dishes.errors.length}`);

// ─── 5. Recipes ───────────────────────────────────────────────────────────────
console.log("\n[5/7] Recipes");
const existingRecipes = await fetchAll("recipes", "id,slug,name,country,dish_id");
const recipeBySlug = new Map(existingRecipes.filter((r) => r.slug).map((r) => [r.slug, r]));
/** pack recipe slug -> live recipe row after upsert (handles alias enrichment). */
const packRecipeToLive = new Map();

for (const raw of pack.recipes || []) {
  const extra = raw._extra || {};
  const row = stripUnderscoreKeys(raw);
  const dishResolved = resolveExisting(dishBySlug, row.dish_slug || row.slug, DISH_SLUG_ALIASES);
  const dish = dishResolved.row || dishBySlug.get(row.dish_slug || row.slug);
  const localNames = Array.isArray(extra.local_names) ? extra.local_names : [];
  const tags = Array.isArray(row.tags) ? [...row.tags] : [];
  for (const name of localNames) {
    if (name && !tags.includes(name)) tags.push(name);
  }

  const payload = {
    name: row.name,
    slug: row.slug,
    country: row.country || "Morocco",
    continent: row.continent || "Africa",
    cuisine_type: row.cuisine_type || "Moroccan",
    category: row.category || null,
    summary: row.summary || null,
    brief_description: row.brief_description || row.summary || null,
    ingredients: row.ingredients || [],
    steps: row.steps || [],
    prep_time: num(row.prep_time ?? row.prep_time_minutes),
    cook_time: num(row.cook_time ?? row.cook_time_minutes),
    prep_time_minutes: num(row.prep_time_minutes ?? row.prep_time),
    cook_time_minutes: num(row.cook_time_minutes ?? row.cook_time),
    servings: num(row.servings),
    difficulty: row.difficulty || null,
    tags,
    // live DB: no recipes.local_names — names merged into tags above
    image_url: row.image_url ?? null,
    is_african: row.is_african !== false,
    calories: row.calories ?? null,
    protein: row.protein ?? null,
    carbs: row.carbs ?? null,
    fats: row.fats ?? null,
    heat_level: num(row.heat_level),
    heat_profile: row.heat_profile || null,
    is_verified_authentic: false,
    world_equivalent_dish: row.world_equivalent_dish ?? null,
    global_rank_taste_atlas: row.global_rank_taste_atlas ?? null,
    cultural_heritage_status: row.cultural_heritage_status || null,
    dietary_tags: row.dietary_tags || null,
    occasion_tags: row.occasion_tags || null,
    allergen_tags: row.allergen_tags || null,
    history: row.history || null,
    history_sources: row.history_sources || [],
    item_type: row.item_type === "drink" ? "drink" : "dish",
    safety_notes: row.safety_notes || null,
    verification_status: row.verification_status || "documented",
    region_id: regionId,
    dish_id: dish?.id && !String(dish.id).startsWith("dry-") ? dish.id : null,
    // omit variant_type -> DB default Modern_City
  };

  // In dry-run dish ids are fake; still record linking intent
  if (dryRun && dish) payload.dish_id = null;

  try {
    const { row: existing, resolvedSlug } = resolveExisting(
      recipeBySlug,
      row.slug,
      RECIPE_SLUG_ALIASES
    );
    if (existing) {
      if (!dryRun) {
        // Keep live slug/name; do not blank image_url.
        const patch = { ...payload };
        delete patch.slug;
        delete patch.name;
        if (patch.image_url == null) delete patch.image_url;
        await api("recipes", {
          method: "PATCH",
          query: `id=eq.${existing.id}`,
          body: patch,
          prefer: "return=minimal",
        });
      }
      packRecipeToLive.set(row.slug, existing);
      if (existing.slug) recipeBySlug.set(existing.slug, existing);
      recipeBySlug.set(row.slug, existing);
      report.recipes.updated++;
      report.existing_enriched.push(
        resolvedSlug === row.slug ? `recipe:${row.slug}` : `recipe:${row.slug}->${resolvedSlug}`
      );
    } else {
      if (!dryRun) {
        const created = await api("recipes", {
          method: "POST",
          body: payload,
          prefer: "return=representation",
        });
        recipeBySlug.set(row.slug, created[0]);
        packRecipeToLive.set(row.slug, created[0]);
      } else {
        const dry = { id: `dry-${row.slug}`, slug: row.slug, name: row.name };
        recipeBySlug.set(row.slug, dry);
        packRecipeToLive.set(row.slug, dry);
      }
      report.recipes.inserted++;
    }
  } catch (err) {
    report.recipes.errors.push(`${row.slug}: ${err.message}`);
  }
}
console.log(`  inserted=${report.recipes.inserted} updated=${report.recipes.updated} errors=${report.recipes.errors.length}`);

// Refresh recipe map with real IDs after inserts (live mode only)
if (!dryRun) {
  const refreshed = await fetchAll("recipes", "id,slug", "country=eq.Morocco");
  for (const r of refreshed) recipeBySlug.set(r.slug, r);
  // also include pack slugs that may not have country filter edge cases
  for (const raw of pack.recipes || []) {
    if (!recipeBySlug.has(raw.slug) || String(recipeBySlug.get(raw.slug).id).startsWith("dry-")) {
      const found = await api("recipes", { query: `select=id,slug&slug=eq.${encodeURIComponent(raw.slug)}` });
      if (found?.[0]) recipeBySlug.set(raw.slug, found[0]);
    }
  }
}

// ─── 6. Recipe ingredients (delete + reinsert per recipe) ─────────────────────
console.log("\n[6/7] Recipe ingredients");
const byRecipe = new Map();
for (const raw of pack.recipe_ingredients || []) {
  const row = stripUnderscoreKeys(raw);
  if (!byRecipe.has(row.recipe_slug)) byRecipe.set(row.recipe_slug, []);
  byRecipe.get(row.recipe_slug).push(row);
}

for (const [recipeSlug, rows] of byRecipe) {
  const recipe =
    packRecipeToLive.get(recipeSlug) ||
    resolveExisting(recipeBySlug, recipeSlug, RECIPE_SLUG_ALIASES).row ||
    recipeBySlug.get(recipeSlug);
  if (!recipe || String(recipe.id).startsWith("dry-")) {
    report.recipe_ingredients.missing_recipe.push(recipeSlug);
    continue;
  }

  if (!dryRun) {
    // count then delete
    const existingRi = await api("recipe_ingredients", {
      query: `select=id&recipe_id=eq.${recipe.id}`,
    });
    report.recipe_ingredients.deleted += Array.isArray(existingRi) ? existingRi.length : 0;
    await api("recipe_ingredients", {
      method: "DELETE",
      query: `recipe_id=eq.${recipe.id}`,
      prefer: "return=minimal",
    });
  }

  // Unique on (recipe_id, ingredient_id) — merge duplicate ingredients in one recipe
  const byIng = new Map();
  for (const row of rows) {
    const ing = ingredientBySlug.get(row.ingredient_slug);
    if (!ing || String(ing.id).startsWith("dry-")) {
      report.recipe_ingredients.missing_ingredient.push(`${recipeSlug}:${row.ingredient_slug}`);
      continue;
    }
    const existing = byIng.get(ing.id);
    if (existing) {
      const notes = [existing.preparation_note, row.preparation_note].filter(Boolean);
      existing.preparation_note = notes.length ? [...new Set(notes)].join("; ") : null;
      const texts = [existing.display_text, row.display_text].filter(Boolean);
      if (texts.length > 1 && texts[0] !== texts[1]) {
        existing.display_text = texts.join(" + ");
      }
      existing.is_optional = existing.is_optional && !!row.is_optional;
      continue;
    }
    byIng.set(ing.id, {
      recipe_id: recipe.id,
      ingredient_id: ing.id,
      quantity: num(row.quantity),
      unit: row.unit || null,
      display_text: row.display_text || null,
      preparation_note: row.preparation_note || null,
      is_optional: !!row.is_optional,
      sort_order: num(row.sort_order) ?? byIng.size + 1,
      source: row.source || "claude-draft-morocco",
      review_status: row.review_status || "proposed",
    });
  }
  const payloads = [...byIng.values()];

  if (!payloads.length) continue;
  if (!dryRun) {
    try {
      for (let i = 0; i < payloads.length; i += 100) {
        const chunk = payloads.slice(i, i + 100);
        await api("recipe_ingredients", {
          method: "POST",
          body: chunk,
          prefer: "return=minimal",
        });
      }
      report.recipe_ingredients.inserted += payloads.length;
    } catch (err) {
      report.recipe_ingredients.errors = report.recipe_ingredients.errors || [];
      report.recipe_ingredients.errors.push(`${recipeSlug}: ${err.message}`);
    }
  } else {
    report.recipe_ingredients.inserted += payloads.length;
  }
}
console.log(
  `  deleted=${report.recipe_ingredients.deleted} inserted=${report.recipe_ingredients.inserted} missing_ing=${report.recipe_ingredients.missing_ingredient.length} missing_recipe=${report.recipe_ingredients.missing_recipe.length}`
);

// ─── 7. Ingredient substitutions ──────────────────────────────────────────────
console.log("\n[7/7] Ingredient substitutions");
const existingSubs = await fetchAll(
  "ingredient_substitutions",
  "id,original_ingredient_id,substitute_ingredient_id,reason"
);
const subKey = (r) => `${r.original_ingredient_id}|${r.substitute_ingredient_id}|${r.reason}`;
const subSet = new Set(existingSubs.map(subKey));

for (const raw of pack.ingredient_substitutions || []) {
  const row = stripUnderscoreKeys(raw);
  const orig = ingredientBySlug.get(row.original_ingredient_slug);
  const sub = ingredientBySlug.get(row.substitute_ingredient_slug);
  if (!orig || !sub) {
    report.ingredient_substitutions.errors.push(
      `missing ${row.original_ingredient_slug} -> ${row.substitute_ingredient_slug}`
    );
    continue;
  }
  const payload = {
    original_ingredient_id: orig.id,
    substitute_ingredient_id: sub.id,
    reason: row.reason || "diaspora",
    substitution_type: row.substitution_type || row.reason || "diaspora",
    notes: row.notes || null,
    quantity_ratio: num(row.quantity_ratio),
    ratio_unit: row.ratio_unit || null,
    flavor_impact: row.flavor_impact || null,
    context_recipe_types: row.context_recipe_types || null,
    is_verified: false,
    review_status: row.review_status || "proposed",
    source: row.source || "claude-draft-morocco",
    model_version: row.model_version || "claude-sonnet-5-5",
    confidence: num(row.confidence),
  };
  const key = subKey(payload);
  if (subSet.has(key)) {
    report.ingredient_substitutions.skipped++;
    continue;
  }
  if (!dryRun) {
    try {
      await api("ingredient_substitutions", {
        method: "POST",
        body: payload,
        prefer: "return=minimal",
      });
      subSet.add(key);
      report.ingredient_substitutions.inserted++;
    } catch (err) {
      report.ingredient_substitutions.errors.push(err.message);
    }
  } else {
    report.ingredient_substitutions.inserted++;
  }
}
console.log(
  `  inserted=${report.ingredient_substitutions.inserted} skipped=${report.ingredient_substitutions.skipped} errors=${report.ingredient_substitutions.errors.length}`
);

report.finished_at = new Date().toISOString();
const outDir = resolve(root, "output");
mkdirSync(outDir, { recursive: true });
const reportPath = resolve(
  outDir,
  `morocco-import-report-${dryRun ? "dry-run-" : ""}${new Date().toISOString().replace(/[:.]/g, "-")}.json`
);
writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\nReport: ${reportPath}`);
console.log(
  JSON.stringify(
    {
      dryRun,
      dishes: report.dishes,
      recipes: report.recipes,
      ingredients: report.ingredients,
      aliases: {
        inserted: report.ingredient_aliases.inserted,
        skipped: report.ingredient_aliases.skipped,
        errors: report.ingredient_aliases.errors.length,
      },
      recipe_ingredients: {
        deleted: report.recipe_ingredients.deleted,
        inserted: report.recipe_ingredients.inserted,
        missing_ingredient: report.recipe_ingredients.missing_ingredient.length,
        missing_recipe: report.recipe_ingredients.missing_recipe.length,
      },
      substitutions: report.ingredient_substitutions,
      existing_enriched: report.existing_enriched.length,
    },
    null,
    2
  )
);

if (
  report.dishes.errors.length ||
  report.recipes.errors.length ||
  report.ingredient_aliases.errors.length > 5 ||
  report.ingredient_substitutions.errors.length
) {
  process.exitCode = 1;
}
