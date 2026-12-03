/**
 * Facet URL indexation policy (S1-07).
 *
 * Allow-list for indexable facet URLs on /recipe-index:
 *  - Bare /recipe-index (no filters)          → index, self-canonical
 *  - Single facet from: country | continent | category | diet | ingredient
 *                                              → index, self-canonical (stable param order)
 *  - `q` alone                                → noindex (search-intent, ephemeral)
 *  - Multi-facet combos or unrecognised params → noindex, follow
 *
 * Canonical for multi-facet or noindex URLs is always the bare index URL.
 * Canonical for allow-listed single-facet URLs is the self-URL with stable param order.
 *
 * Stable param order follows FACET_KEYS: q, country, continent, category, diet, difficulty, time, ingredient.
 */

import {
  canonicalCountrySlug,
  facetCountryLabel,
  toCountrySlug,
} from "./countryCanonical.mjs";

const SITE_ORIGIN = "https://www.ladhaquest.com";
const INDEX_PATH = "/recipe-index";

/** Canonical param insertion order. */
const FACET_KEYS = [
  "q",
  "country",
  "continent",
  "category",
  "diet",
  "difficulty",
  "time",
  "ingredient",
] as const;

/**
 * Facets whose single-facet URL is indexable.
 * `country` is intentionally excluded — `/country/{slug}` owns that hub
 * (GSC was clustering ?country= facets against country pages).
 * `continent` only indexes Africa (Africa-first); Europe/Asia/etc. noindex.
 */
const INDEXABLE_SINGLE_FACETS = new Set<string>([
  "continent",
  "category",
  "diet",
  "ingredient",
]);

const INDEXABLE_CONTINENTS = new Set(["africa"]);

/**
 * Returns true when the facet URL combination is in the allow-list for indexing.
 *
 * @param params - URLSearchParams from the current /recipe-index URL.
 */
export function shouldIndexFacetUrl(params: URLSearchParams): boolean {
  // Collect which known facets are active (non-empty value).
  const active = FACET_KEYS.filter((k) => {
    const v = params.get(k);
    return v !== null && v.trim() !== "";
  });

  // No active facets — bare index is always indexable.
  if (active.length === 0) return true;

  if (active.length === 1 && active[0] === "continent") {
    const continent = params.get("continent")?.trim().toLowerCase() || "";
    return INDEXABLE_CONTINENTS.has(continent);
  }

  // Exactly one active facet in the allow-list → indexable.
  if (active.length === 1 && INDEXABLE_SINGLE_FACETS.has(active[0])) return true;

  // Everything else (country facet, multi-facet, q alone, etc.) → noindex.
  return false;
}

/**
 * Returns the canonical URL for a /recipe-index facet combination.
 *
 * - Country-only facet → `/country/{slug}` (or `/countries` if non-indexable)
 * - Multi-facet or noindex combos → bare index URL
 * - Allow-listed single-facet → self-canonical with stable param order
 *
 * @param params - URLSearchParams from the current /recipe-index URL.
 */
export function canonicalForFacetUrl(params: URLSearchParams): string {
  // `?country=IT` and `?country=Italy` are the same list. Declare the display
  // name as canonical so Google does not have to choose between them.
  const normalized = new URLSearchParams(params);
  const country = normalized.get("country")?.trim();
  if (country) {
    const label = facetCountryLabel(country);
    if (label) normalized.set("country", label);
  }

  const active = FACET_KEYS.filter((k) => {
    const v = normalized.get(k);
    return v !== null && v.trim() !== "";
  });

  // Country listing lives on /country/{slug}, not the facet URL.
  if (active.length === 1 && active[0] === "country") {
    const label = normalized.get("country")?.trim() || "";
    const slug = toCountrySlug(label);
    const canon = canonicalCountrySlug(slug);
    if (canon) return `${SITE_ORIGIN}/country/${canon}`;
    return `${SITE_ORIGIN}/countries`;
  }

  // Non-Africa continent facets → bare index (Africa-first).
  if (active.length === 1 && active[0] === "continent") {
    const continent = normalized.get("continent")?.trim().toLowerCase() || "";
    if (!INDEXABLE_CONTINENTS.has(continent)) {
      return `${SITE_ORIGIN}${INDEX_PATH}`;
    }
  }

  if (!shouldIndexFacetUrl(normalized)) {
    return `${SITE_ORIGIN}${INDEX_PATH}`;
  }

  // Bare index → canonical without query string.
  if (active.length === 0) {
    return `${SITE_ORIGIN}${INDEX_PATH}`;
  }

  // Single allow-listed facet → stable ordered params.
  const ordered = new URLSearchParams();
  for (const k of FACET_KEYS) {
    const v = normalized.get(k);
    if (v && v.trim()) ordered.set(k, v.trim());
  }
  return `${SITE_ORIGIN}${INDEX_PATH}?${ordered.toString()}`;
}
