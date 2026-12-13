/**
 * Recipe lifecycle helpers (T11).
 * Public surfaces: status=published AND noindex=false.
 */

import { isPubliclyListable, type RightsInput } from "@/lib/content-rights";

export type RecipeStatus = "draft" | "in_review" | "published" | "archived";

export type LifecycleInput = RightsInput & {
  status?: string | null;
  noindex?: boolean | null;
  published_at?: string | null;
};

/** PostgREST filter fragment for public catalog reads. */
export const PUBLIC_RECIPE_FILTER = "status=eq.published&noindex=eq.false";

/** Apply publish gate on a Supabase recipes query builder. */
export function applyPublicRecipeGate<T extends { eq: (col: string, val: unknown) => T }>(
  query: T
): T {
  return query.eq("status", "published").eq("noindex", false);
}

/** Whether a row may appear in sitemap / index / recommendations. */
export function isPubliclyPublished(recipe: LifecycleInput): boolean {
  const status = (recipe.status || "").toLowerCase();
  // Column not loaded yet — fall back to rights + assume published.
  if (!status) {
    if (recipe.noindex === true) return false;
    return isPubliclyListable(recipe);
  }
  if (status !== "published") return false;
  if (recipe.noindex === true) return false;
  return isPubliclyListable(recipe);
}

export function shouldNoIndexRecipe(recipe: LifecycleInput | null | undefined): boolean {
  if (!recipe) return true;
  if (recipe.noindex === true) return true;
  const status = (recipe.status || "").toLowerCase();
  if (status && status !== "published") return true;
  return !isPubliclyListable(recipe);
}

export const BLOCKER_LABELS: Record<string, string> = {
  missing_country: "Missing country",
  rights_unconfirmed: "Rights unconfirmed",
  ingredients_not_normalised: "Ingredients not normalised",
  missing_times: "Missing prep/cook times",
  missing_servings: "Missing servings",
  missing_summary: "Missing summary",
  non_african_pending_d1: "Non-African (pending D1)",
  missing_image: "Missing image",
  missing_steps: "Missing steps",
};
