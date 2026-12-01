/**
 * Shared NutritionInformation builder for Recipe JSON-LD.
 * Only emit when at least one real value exists — never invent macros.
 */

/**
 * @param {{ calories?: number|null, protein?: number|null, carbs?: number|null, fats?: number|null }} recipe
 * @returns {Record<string, string>|undefined}
 */
export function buildRecipeNutrition(recipe) {
  if (!recipe) return undefined;
  const calories = recipe.calories;
  const protein = recipe.protein;
  const carbs = recipe.carbs;
  const fats = recipe.fats;

  const hasCalories = calories != null && Number(calories) > 0;
  const hasProtein = protein != null && Number(protein) >= 0;
  const hasCarbs = carbs != null && Number(carbs) >= 0;
  const hasFats = fats != null && Number(fats) >= 0;

  if (!hasCalories && !hasProtein && !hasCarbs && !hasFats) return undefined;

  return {
    "@type": "NutritionInformation",
    ...(hasCalories ? { calories: `${Number(calories)} calories` } : {}),
    ...(hasProtein ? { proteinContent: `${Number(protein)} g` } : {}),
    ...(hasCarbs ? { carbohydrateContent: `${Number(carbs)} g` } : {}),
    ...(hasFats ? { fatContent: `${Number(fats)} g` } : {}),
  };
}
