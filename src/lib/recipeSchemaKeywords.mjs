/**
 * Build schema.org Recipe.keywords for Google enrichment.
 * Shared by RecipeSchema (via TS wrapper) and prerender-seo.mjs.
 */

import { asNameList, collectAlternateNames } from "./localDishNames.mjs";
import { withoutWrongDietLabels } from "./dietTagCheck.mjs";

/**
 * @param {{
 *   name?: string|null,
 *   country?: string|null,
 *   ethnic_group?: string|null,
 *   tags?: unknown,
 *   dietary_tags?: unknown,
 *   ingredients?: unknown,
 *   occasion_tags?: unknown,
 *   local_names?: unknown,
 *   original_name_native?: string|null,
 * }} recipe
 * @returns {string}
 */
export function buildRecipeKeywords(recipe) {
  const asStrings = asNameList;
  const alternates = collectAlternateNames(recipe);

  const parts = [
    ...withoutWrongDietLabels(asStrings(recipe?.tags), recipe),
    ...withoutWrongDietLabels(asStrings(recipe?.dietary_tags), recipe),
    ...asStrings(recipe?.occasion_tags),
    ...alternates,
    ...alternates.map((n) => `${n} recipe`),
    recipe?.ethnic_group || "",
    recipe?.country ? `${recipe.country} cuisine` : "",
    recipe?.country ? `${recipe.country} food` : "",
    "african recipes",
    "african diaspora recipes",
    recipe?.name || "",
    recipe?.name ? `${recipe.name} recipe` : "",
  ].filter(Boolean);

  const unique = [
    ...new Set(parts.map((p) => String(p).trim().toLowerCase()).filter(Boolean)),
  ];
  return unique.slice(0, 28).join(", ");
}
