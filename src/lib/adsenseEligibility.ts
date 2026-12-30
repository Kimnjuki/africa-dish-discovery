import { isAfricanRecipe } from "@/lib/africaFilter";
import { shouldNoIndexRecipe } from "@/lib/recipe-lifecycle";
import { isEgyptMinaSlug } from "@/lib/recipeSlugAliases.mjs";
import { isCookbookDerived } from "@/lib/content-rights";
import { isAdBlockedPath } from "@/lib/adsense";
import { isCulturalNote } from "@/lib/culturalNotePages.mjs";

type RecipeLike = {
  name?: string | null;
  slug?: string | null;
  summary?: string | null;
  brief_description?: string | null;
  history?: string | null;
  category?: string | null;
  tags?: string[] | null;
  ingredients?: unknown;
  steps?: unknown;
  country?: string | null;
  is_african?: boolean | null;
  continent?: string | null;
  noindex?: boolean | null;
  status?: string | null;
} | null;

function listLen(value: unknown): number {
  if (!value) return 0;
  if (Array.isArray(value)) return value.length;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.length : value.trim() ? 1 : 0;
    } catch {
      return value.trim() ? 1 : 0;
    }
  }
  return 0;
}

/**
 * Only show ads on substantial, indexable African recipe pages.
 * Keeps AdSense inventory away from thin, rights-quarantined, or policy-risky URLs.
 */
export function recipeAllowsAds(
  recipe: RecipeLike,
  opts?: { slug?: string; pathname?: string }
): boolean {
  if (!recipe) return false;
  const slug = String(opts?.slug || recipe.slug || "");
  if (opts?.pathname && isAdBlockedPath(opts.pathname)) return false;
  if (isEgyptMinaSlug(slug)) return false;
  if (shouldNoIndexRecipe(recipe)) return false;
  if (isCulturalNote({ ...recipe, slug })) return false;
  if (isCookbookDerived(recipe)) return false;
  if (!isAfricanRecipe(recipe)) return false;

  const summary = String(recipe.summary || recipe.brief_description || "").trim();
  const ingredients = listLen(recipe.ingredients);
  const steps = listLen(recipe.steps);
  // Minimum substance so reviewers don't see ads on empty shells.
  if (summary.length < 40) return false;
  if (ingredients < 3) return false;
  if (steps < 2) return false;
  return true;
}
