/**
 * Resolve a dish encyclopedia slug/row to the canonical recipe slug.
 * Exact slug first, then dish_id, name (+ country), then unique slug-stem match.
 * Results are passed through recipe alias canonicalisation so dish shells never
 * land on *-egypt-mina losers when a cleaner slug exists.
 */

import { canonicalRecipeSlug } from "./recipeSlugAliases.mjs";

const GEO_SUFFIXES = [
  "-s-o-tom-and-pr-ncipe",
  "-sao-tome-and-principe",
  "-sao-tome",
  "-santomense",
  "-niger-delta-ng",
  "-sierra-leone-sierra-leone",
  "-central-african-republic",
  "-republic-of-the-congo",
  "-guinea-bissau",
  "-south-africa",
  "-burkina-faso",
  "-ivory-coast",
  "-c-te-d-ivoire",
  "-cote-d-ivoire",
  "-west-africa",
  "-south-sudan",
  "-madagascar",
  "-mozambique",
  "-mauritania",
  "-mauritius",
  "-seychelles",
  "-cameroon",
  "-ethiopia",
  "-tanzania",
  "-zimbabwe",
  "-botswana",
  "-lesotho",
  "-eswatini",
  "-namibia",
  "-nigeria",
  "-senegal",
  "-uganda",
  "-rwanda",
  "-burundi",
  "-liberia",
  "-somalia",
  "-djibouti",
  "-comoros",
  "-gabon",
  "-angola",
  "-malawi",
  "-zambia",
  "-ghana",
  "-kenya",
  "-sudan",
  "-egypt-mina",
  "-egypt",
  "-niger",
  "-benin",
  "-togo",
  "-mali",
  "-chad",
  "-congo",
  "-tunisia",
  "-algeria",
  "-morocco",
  "-north",
  "-south",
  "-snack",
  "-greens",
  "-cassava-leaf",
  "-ng",
  "-gh",
  "-ke",
  "-et",
  "-za",
  "-sn",
  "-tz",
  "-ug",
  "-ci",
];

export function normalizeDishName(name) {
  return String(name || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizeCountry(country) {
  return String(country || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function stemDishSlug(slug) {
  let s = String(slug || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  let changed = true;
  while (changed) {
    changed = false;
    for (const suf of GEO_SUFFIXES) {
      if (s.endsWith(suf) && s.length - suf.length >= 4) {
        s = s.slice(0, -suf.length).replace(/-+$/g, "");
        changed = true;
        break;
      }
    }
  }
  return s;
}

function pickByCountry(hits, dishCountry) {
  if (!hits?.length) return null;
  const country = normalizeCountry(dishCountry);
  if (!country) {
    // No dish country → only safe when the recipe match is unique.
    return hits.length === 1 ? hits[0].slug : null;
  }
  const same = hits.filter((h) => h.country === country);
  if (same.length === 1) return same[0].slug;
  // Soft country token overlap (sao tome / ivory coast)
  const tokens = country.split(" ").filter((t) => t.length > 3);
  if (tokens.length) {
    const soft = hits.filter((h) =>
      tokens.some((t) => h.country.includes(t) || h.slug.includes(t))
    );
    if (soft.length === 1) return soft[0].slug;
  }
  return null;
}

/**
 * @param {Array<{ id?: string, slug?: string, name?: string, country?: string|null, dish_id?: string|null }>} recipes
 */
export function buildDishRecipeIndexes(recipes) {
  const bySlug = new Map();
  /** @type {Map<string, { slug: string, country: string }[]>} */
  const byName = new Map();
  const byDishId = new Map();
  /** @type {Map<string, { slug: string, country: string }[]>} */
  const byStem = new Map();

  for (const r of recipes || []) {
    if (!r?.slug) continue;
    const country = normalizeCountry(r.country);
    bySlug.set(r.slug, r.slug);
    const n = normalizeDishName(r.name);
    if (n) {
      const list = byName.get(n) || [];
      list.push({ slug: r.slug, country });
      byName.set(n, list);
    }
    if (r.dish_id) byDishId.set(String(r.dish_id), r.slug);
    const stem = stemDishSlug(r.slug);
    if (!stem) continue;
    const list = byStem.get(stem) || [];
    if (!list.some((x) => x.slug === r.slug)) list.push({ slug: r.slug, country });
    byStem.set(stem, list);
  }

  return { bySlug, byName, byDishId, byStem };
}

/**
 * @param {{ id?: string, slug?: string, name?: string, country?: string|null }} dish
 * @param {ReturnType<typeof buildDishRecipeIndexes>} indexes
 * @returns {string | null}
 */
export function resolveDishRecipeSlug(dish, indexes) {
  if (!dish?.slug || !indexes) return null;
  const { bySlug, byName, byDishId, byStem } = indexes;

  let resolved = null;

  if (bySlug.has(dish.slug)) resolved = bySlug.get(dish.slug);
  else if (dish.id && byDishId.has(String(dish.id))) {
    resolved = byDishId.get(String(dish.id));
  } else {
    const n = normalizeDishName(dish.name);
    if (n && byName.has(n)) {
      resolved = pickByCountry(byName.get(n), dish.country);
    }
    if (!resolved) {
      const stem = stemDishSlug(dish.slug);
      if (stem && byStem.has(stem)) {
        resolved = pickByCountry(byStem.get(stem), dish.country);
      }
    }
  }

  if (!resolved) return null;
  const canon = canonicalRecipeSlug(resolved);
  // Only swap to alias winner when that slug exists in the recipe catalog.
  if (canon !== resolved && bySlug.has(canon)) return canon;
  return resolved;
}
