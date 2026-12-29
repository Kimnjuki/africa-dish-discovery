/**
 * When the text shared by every recipe page last changed: the "Cultural context" section was added on this date.
 * Move it forward only when the visible recipe text changes, not for layout, links or schema.
 */
export const RECIPE_PAGE_TEXT_REVISED = "2026-12-27T22:14:37.000Z";

/**
 * The later of the recipe's own edit and the last change to the shared page text.
 *
 * @param {{ updated_at?: string | null, created_at?: string | null }} recipe
 * @returns {string}
 */
export function recipeModifiedDate(recipe) {
  const own = recipe?.updated_at || recipe?.created_at || "";
  return Date.parse(own) > Date.parse(RECIPE_PAGE_TEXT_REVISED) ? own : RECIPE_PAGE_TEXT_REVISED;
}
