/**
 * Build schema.org Recipe.keywords for Google enrichment.
 * Shared by RecipeSchema (via TS wrapper) and prerender-seo.mjs.
 */

import { asNameList, collectAlternateNames } from "./localDishNames.mjs";
import { withoutWrongDietLabels } from "./dietTagCheck.mjs";
import { recipeCategoryValue } from "./recipeSchemaPolicy.mjs";

/** People act on these for allergies or faith, so they need diet_claims_verified, not just no contradiction. */
const NEEDS_PROOF = /^(gluten|dairy|nut|egg|soy|lactose|alcohol)[-_ ]free\b|^(halal|kosher)$/i;
const PANTRY_BASICS = /\b(water|salt|oil|pepper|sugar|garlic|onions?|ice|ground|glasses|garnish|optional)\b/i;

/** Up to three defining ingredients, e.g. "goat meat", "cassava leaves". */
function mainIngredients(recipe) {
  const list = Array.isArray(recipe?.ingredients) ? recipe.ingredients : [];
  return list
    .map((i) => (i && typeof i === "object" ? String(i.name || i.item || "").split(/[(,]/)[0].trim() : ""))
    .filter((name) => /^[\p{L}][\p{L}\s'’-]{2,24}$/u.test(name) && !PANTRY_BASICS.test(name))
    .slice(0, 3);
}

/**
 * @param {{
 *   name?: string|null,
 *   country?: string|null,
 *   ethnic_group?: string|null,
 *   tags?: unknown,
 *   dietary_tags?: unknown,
 *   ingredients?: unknown,
 *   category?: string|null,
 *   diet_claims_verified?: boolean|null,
 *   occasion_tags?: unknown,
 *   local_names?: unknown,
 *   original_name_native?: string|null,
 * }} recipe
 * @returns {string}
 */
export function buildRecipeKeywords(recipe) {
  const asStrings = asNameList;
  const alternates = collectAlternateNames(recipe);

  const labels = (tags) =>
    withoutWrongDietLabels(asStrings(tags), recipe).filter((t) => recipe?.diet_claims_verified || !NEEDS_PROOF.test(String(t).trim()));

  const parts = [
    ...labels(recipe?.tags),
    ...labels(recipe?.dietary_tags),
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
    recipe?.name ? recipeCategoryValue(recipe?.category) : "",
    ...mainIngredients(recipe),
  ].filter(Boolean);

  const unique = [
    ...new Set(parts.map((p) => String(p).trim().toLowerCase()).filter(Boolean)),
  ];
  return unique.slice(0, 28).join(", ");
}
