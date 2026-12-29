/**
 * pantryRecipeMatch.ts  (T31)
 * Rank recipes by how much of each one a pantry covers. The scoring runs in the database
 * (match_recipes_for_ingredients), because recipe_ingredients is far larger than the 1,000 rows
 * the API returns per request.
 */

import { supabase } from "@/integrations/supabase/client";

export interface MatchRecipesOptions {
  /** Pre-resolved pantry ingredient UUIDs. */
  pantryIngredientIds: string[];
  /** Minimum coverage (0–1) to include in results. Default: 0. */
  minCoverage?: number;
  /** Maximum number of results to return. Default: 50. */
  limit?: number;
}

export interface MatchedRecipe {
  recipe_id: string;
  /** 0–1 share of required ingredients in the pantry. Salt, water, oil and pepper count as owned. */
  coverage: number;
  /** Required ingredients not in the pantry, including any we could not identify. */
  missingCount: number;
}

/** Published recipes that use at least one pantry ingredient, best match first. */
export async function matchRecipesForPantry({
  pantryIngredientIds,
  minCoverage = 0,
  limit = 50,
}: MatchRecipesOptions): Promise<MatchedRecipe[]> {
  if (!pantryIngredientIds.length) return [];
  const { data, error } = await supabase.rpc("match_recipes_for_ingredients", {
    p_ingredient_ids: pantryIngredientIds,
    p_min_coverage: minCoverage,
    p_limit: limit,
  });
  if (error) throw new Error(error.message);
  return (data || []).map((row) => ({
    recipe_id: row.recipe_id,
    coverage: Number(row.coverage),
    missingCount: row.missing_count,
  }));
}
