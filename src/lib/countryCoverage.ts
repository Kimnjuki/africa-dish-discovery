/**
 * Live, auditable African recipe counts by country.
 * Used by /coverage, /countries, and open-data surfaces so catalog claims
 * are verifiable — not just homepage headlines.
 */

import { supabase } from "@/integrations/supabase/client";
import { applyPublicRecipeGate } from "@/lib/recipe-lifecycle";
import {
  AFRICAN_COUNTRY_COUNT,
  COUNTRY_DEFS,
  resolveCountryLabel,
  type CountryDef,
} from "@/lib/countries";
import { canonicalCountrySlug, countryDisplayName } from "@/lib/countryCanonical";
import { getCountryFlag } from "@/utils/countryFlags";

export type CountryCoverageRow = {
  slug: string;
  name: string;
  iso2: string;
  subregion: string;
  count: number;
  flag: string;
};

export type CountryCoverageSnapshot = {
  generatedAt: string;
  totalRecipes: number;
  countriesWithRecipes: number;
  africanCountryTarget: number;
  coveragePercent: number;
  rows: CountryCoverageRow[];
};

const AFRICAN_DEFS: CountryDef[] = COUNTRY_DEFS.filter((c) => c.is_african);

/** Fetch every public African recipe's country and aggregate into a ledger. */
export async function fetchCountryCoverage(): Promise<CountryCoverageSnapshot> {
  const countBySlug = new Map<string, number>();
  const PAGE = 1000;

  for (let from = 0; from < 8000; from += PAGE) {
    const { data, error } = await applyPublicRecipeGate(
      supabase
        .from("recipes")
        .select("country")
        .or("is_african.eq.true,continent.eq.Africa")
    )
      .not("country", "is", null)
      .range(from, from + PAGE - 1);

    if (error || !data || data.length === 0) break;

    for (const row of data) {
      const raw = (row as { country: string | null }).country?.trim();
      if (!raw) continue;
      const def = resolveCountryLabel(raw);
      if (!def?.is_african) continue;
      countBySlug.set(def.slug, (countBySlug.get(def.slug) || 0) + 1);
    }

    if (data.length < PAGE) break;
  }

  const rows: CountryCoverageRow[] = AFRICAN_DEFS.map((def) => {
    const count = countBySlug.get(def.slug) || 0;
    const publicSlug = canonicalCountrySlug(def.slug) || def.slug;
    const name = countryDisplayName(publicSlug) || def.name;
    return {
      slug: publicSlug,
      name,
      iso2: def.iso2,
      subregion: def.subregion || "Africa",
      count,
      flag: getCountryFlag(name),
    };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const totalRecipes = rows.reduce((sum, r) => sum + r.count, 0);
  const countriesWithRecipes = rows.filter((r) => r.count > 0).length;

  return {
    generatedAt: new Date().toISOString(),
    totalRecipes,
    countriesWithRecipes,
    africanCountryTarget: AFRICAN_COUNTRY_COUNT,
    coveragePercent: Math.min(
      100,
      Math.round((countriesWithRecipes / AFRICAN_COUNTRY_COUNT) * 100)
    ),
    rows,
  };
}

export function coverageJsonPayload(snapshot: CountryCoverageSnapshot) {
  return {
    name: "LadhaQuest African Recipe Coverage Ledger",
    description:
      "Public, auditable count of published African recipes per country. Counts reflect live catalog filters (published, indexable, African).",
    url: "https://www.ladhaquest.com/coverage",
    generated_at: snapshot.generatedAt,
    totals: {
      recipes: snapshot.totalRecipes,
      countries_with_recipes: snapshot.countriesWithRecipes,
      african_countries_target: snapshot.africanCountryTarget,
      coverage_percent: snapshot.coveragePercent,
    },
    countries: snapshot.rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      iso2: r.iso2,
      subregion: r.subregion,
      recipe_count: r.count,
      url: `https://www.ladhaquest.com/country/${r.slug}`,
    })),
  };
}
