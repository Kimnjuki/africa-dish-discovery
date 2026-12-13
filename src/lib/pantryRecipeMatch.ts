/**
 * pantryRecipeMatch.ts  (T31)
 * Compute recipe "coverage" from recipe_ingredients vs a user's pantry
 * ingredient_ids, treating a fixed list of universal staples as always present.
 *
 * Usage:
 *   import { computePantryCoverage, matchRecipesForPantry } from "@/lib/pantryRecipeMatch";
 *
 * This module works without a live DB: it operates purely on ingredient_id
 * arrays that the caller supplies (e.g. from an already-fetched pantry).
 * The `matchRecipesForPantry` helper does fetch recipe_ingredients from
 * Supabase when available.
 */

import { supabase } from "@/integrations/supabase/client";

// ── Universal staples treated as always-in-pantry ─────────────────────────────
// Slugs/names expected to match ingredients.slug or ingredients.name (lowercased).
// Extend this list as UX / data evolves.
export const STAPLE_SLUGS: readonly string[] = [
  "salt",
  "water",
  "oil",
  "pepper",
  "black-pepper",
  "vegetable-oil",
  "cooking-oil",
];

/** A single ingredient requirement from recipe_ingredients. */
export interface RecipeIngredientRow {
  recipe_id:     string;
  ingredient_id: string | null;
  is_optional:   boolean;
}

/** Coverage score for a single recipe. */
export interface PantryCoverageResult {
  recipe_id:        string;
  /** 0–1 fraction of required (non-optional) ingredients in pantry + staples. */
  coverage:         number;
  /** Number of required ingredients covered. */
  coveredCount:     number;
  /** Total required ingredients (excluding optionals). */
  requiredCount:    number;
  /** ingredient_ids that are required but NOT in pantry or staples. */
  missingIds:       string[];
}

/**
 * Compute coverage for one recipe given the user's pantry ingredient_ids and
 * the pre-loaded set of staple ingredient_ids.
 */
export function computePantryCoverage(
  recipeIngredients: RecipeIngredientRow[],
  pantryIngredientIds: Set<string>,
  stapleIngredientIds: Set<string>,
): PantryCoverageResult {
  const recipeId = recipeIngredients[0]?.recipe_id ?? "";
  const required = recipeIngredients.filter(
    (ri) => !ri.is_optional && ri.ingredient_id !== null
  );

  if (required.length === 0) {
    return {
      recipe_id:    recipeId,
      coverage:     1,
      coveredCount: 0,
      requiredCount: 0,
      missingIds:   [],
    };
  }

  const have    = (id: string) => pantryIngredientIds.has(id) || stapleIngredientIds.has(id);
  const covered = required.filter((ri) => have(ri.ingredient_id!));
  const missing = required
    .filter((ri) => !have(ri.ingredient_id!))
    .map((ri) => ri.ingredient_id!);

  return {
    recipe_id:     recipeId,
    coverage:      covered.length / required.length,
    coveredCount:  covered.length,
    requiredCount: required.length,
    missingIds:    missing,
  };
}

/**
 * Resolve staple ingredient UUIDs from the ingredients table.
 * Returns an empty set if the table is not reachable.
 */
export async function resolveStapleIds(): Promise<Set<string>> {
  try {
    const { data, error } = await supabase
      .from("ingredients")
      .select("id, slug, name")
      .or(
        STAPLE_SLUGS.map((s) => `slug.eq.${s}`).join(",") +
        "," +
        STAPLE_SLUGS.map((s) => `name.ilike.${s}`).join(",")
      );
    if (error || !data) return new Set();
    return new Set(data.map((r) => r.id));
  } catch {
    return new Set();
  }
}

export interface MatchRecipesOptions {
  /** Pre-resolved pantry ingredient UUIDs. */
  pantryIngredientIds: string[];
  /** Recipe UUIDs to evaluate (leave empty to evaluate all published recipes). */
  recipeIds?: string[];
  /** Minimum coverage (0–1) to include in results. Default: 0. */
  minCoverage?: number;
  /** Maximum number of results to return. Default: 50. */
  limit?: number;
}

export interface MatchedRecipe extends PantryCoverageResult {
  /** Recipes sorted by coverage desc, then by number of missing ingredients asc. */
  sortKey: number;
}

/**
 * Fetch recipe_ingredients for the requested recipes and return coverage scores
 * sorted by best match first.
 *
 * This is the main entry point for the pantry dashboard.
 */
export async function matchRecipesForPantry(
  opts: MatchRecipesOptions
): Promise<MatchedRecipe[]> {
  const {
    pantryIngredientIds,
    recipeIds,
    minCoverage = 0,
    limit = 50,
  } = opts;

  const pantrySet   = new Set(pantryIngredientIds);
  const stapleSet   = await resolveStapleIds();

  // Build query
  let query = supabase
    .from("recipe_ingredients")
    .select("recipe_id, ingredient_id, is_optional")
    .not("ingredient_id", "is", null);

  if (recipeIds && recipeIds.length > 0) {
    query = query.in("recipe_id", recipeIds);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  // Group by recipe_id
  const byRecipe = new Map<string, RecipeIngredientRow[]>();
  for (const row of data) {
    if (!row.recipe_id) continue;
    const list = byRecipe.get(row.recipe_id) ?? [];
    list.push({
      recipe_id:     row.recipe_id,
      ingredient_id: row.ingredient_id,
      is_optional:   row.is_optional ?? false,
    });
    byRecipe.set(row.recipe_id, list);
  }

  const results: MatchedRecipe[] = [];
  for (const [, rows] of byRecipe) {
    const cov = computePantryCoverage(rows, pantrySet, stapleSet);
    if (cov.coverage < minCoverage) continue;
    results.push({
      ...cov,
      // Sort key: coverage desc (negated), then missing count asc
      sortKey: -cov.coverage * 1000 + cov.missingIds.length,
    });
  }

  results.sort((a, b) => a.sortKey - b.sortKey);
  return results.slice(0, limit);
}
