/**
 * Conservative diet / allergen claim helpers (T02).
 *
 * Rules:
 * - Legacy hand-typed `dietary_tags` / `allergen_tags` are NEVER treated as proven facts.
 * - A "safe for X" claim is only returned when status is `derived` or `verified`.
 * - Unknown / incomplete coverage ⇒ not safe (never claim safety).
 */

export type DietClaimStatus = "derived" | "verified" | "unknown" | "legacy_hidden";

export type DietClaim = {
  claim: string;
  status: DietClaimStatus;
};

export type RecipeDietInput = {
  dietary_tags?: string[] | null;
  allergen_tags?: string[] | null;
  /** When true, reviewer confirmed claims (future T02 DB column). */
  diet_claims_verified?: boolean | null;
  /** From recipe_derived_flags once T13/T02 DB view exists. */
  derived?: {
    coverage: number;
    allergens?: string[];
    is_vegan?: boolean;
    is_vegetarian?: boolean;
    is_gluten_free?: boolean;
    is_dairy_free?: boolean;
    is_nut_free?: boolean;
  } | null;
};

const DIET_FLAG_KEYS = [
  ["vegan", "is_vegan"],
  ["vegetarian", "is_vegetarian"],
  ["gluten-free", "is_gluten_free"],
  ["dairy-free", "is_dairy_free"],
  ["nut-free", "is_nut_free"],
] as const;

/** Public copy when legacy badges are suppressed. */
export const ALLERGEN_VERIFYING_NOTICE =
  "Allergen information is being verified. Always check labels; substitutions change allergen risk.";

/**
 * Returns diet badges safe to show in UI.
 * Empty until derived coverage is complete or a reviewer verified the claims.
 */
export function getDisplayableDietClaims(recipe: RecipeDietInput): DietClaim[] {
  if (recipe.diet_claims_verified) {
    return (recipe.dietary_tags || [])
      .map((t) => String(t).trim())
      .filter(Boolean)
      .map((claim) => ({ claim, status: "verified" as const }));
  }

  const d = recipe.derived;
  if (d && d.coverage === 1) {
    const out: DietClaim[] = [];
    for (const [label, key] of DIET_FLAG_KEYS) {
      if (d[key]) out.push({ claim: label, status: "derived" });
    }
    return out;
  }

  // Legacy tags exist but must not be shown as facts.
  return [];
}

/**
 * Allergen list for UI. Only when fully derived (coverage=1) or verified.
 * Otherwise returns null → show ALLERGEN_VERIFYING_NOTICE.
 */
export function getDisplayableAllergens(recipe: RecipeDietInput): string[] | null {
  if (recipe.diet_claims_verified && (recipe.allergen_tags?.length ?? 0) > 0) {
    return [...new Set((recipe.allergen_tags || []).map((a) => String(a).trim()).filter(Boolean))];
  }
  const d = recipe.derived;
  if (d && d.coverage === 1) {
    return [...new Set((d.allergens || []).map((a) => String(a).trim()).filter(Boolean))];
  }
  return null;
}

/** True only when we can assert the recipe is safe for a diet claim. */
export function isClaimSafeFor(recipe: RecipeDietInput, claim: string): boolean {
  const needle = claim.toLowerCase().trim();
  return getDisplayableDietClaims(recipe).some(
    (c) => c.claim.toLowerCase() === needle && (c.status === "derived" || c.status === "verified")
  );
}

/**
 * schema.org suitableForDiet URLs — only derived/verified claims.
 * Never emit from legacy dietary_tags alone.
 */
export function suitableForDietUrls(recipe: RecipeDietInput): string[] | undefined {
  const map: Record<string, string> = {
    vegan: "https://schema.org/VeganDiet",
    vegetarian: "https://schema.org/VegetarianDiet",
    "gluten-free": "https://schema.org/GlutenFreeDiet",
    "dairy-free": "https://schema.org/LowLactoseDiet",
    "nut-free": "https://schema.org/RestrictedDiet",
    halal: "https://schema.org/HalalDiet",
    kosher: "https://schema.org/KosherDiet",
  };
  const urls = getDisplayableDietClaims(recipe)
    .filter((c) => c.status === "derived" || c.status === "verified")
    .map((c) => map[c.claim.toLowerCase()])
    .filter((u): u is string => Boolean(u));
  return urls.length ? [...new Set(urls)] : undefined;
}

/** Unit-test helper: unknown ingredient coverage must never yield a safe claim. */
export function assertUnknownNeverSafe(recipe: RecipeDietInput): boolean {
  if (recipe.derived && recipe.derived.coverage < 1 && !recipe.diet_claims_verified) {
    return getDisplayableDietClaims(recipe).length === 0 && getDisplayableAllergens(recipe) === null;
  }
  if (!recipe.derived && !recipe.diet_claims_verified) {
    // Legacy-only input
    return getDisplayableDietClaims(recipe).length === 0 && getDisplayableAllergens(recipe) === null;
  }
  return true;
}
