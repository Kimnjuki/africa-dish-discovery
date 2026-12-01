import { buildRecipeNutrition as buildRecipeNutritionJs } from "./recipeSchemaNutrition.mjs";

export type RecipeNutritionInput = {
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
};

export function buildRecipeNutrition(
  recipe: RecipeNutritionInput
): Record<string, string> | undefined {
  return buildRecipeNutritionJs(recipe) as Record<string, string> | undefined;
}
