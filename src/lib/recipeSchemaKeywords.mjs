/**
 * Build schema.org Recipe.keywords for Google enrichment.
 * Shared by RecipeSchema (via TS wrapper) and prerender-seo.mjs.
 */

/**
 * @param {{
 *   name?: string|null,
 *   country?: string|null,
 *   ethnic_group?: string|null,
 *   tags?: unknown,
 *   dietary_tags?: unknown,
 *   occasion_tags?: unknown,
 *   local_names?: unknown,
 * }} recipe
 * @returns {string}
 */
export function buildRecipeKeywords(recipe) {
  const asStrings = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) {
      return value.map((v) => String(v ?? "").trim()).filter(Boolean);
    }
    if (typeof value === "string") {
      return value
        .split(/[,;|]/)
        .map((v) => v.trim())
        .filter(Boolean);
    }
    return [];
  };

  const parts = [
    ...asStrings(recipe?.tags),
    ...asStrings(recipe?.dietary_tags),
    ...asStrings(recipe?.occasion_tags),
    ...asStrings(recipe?.local_names),
    recipe?.ethnic_group || "",
    recipe?.country ? `${recipe.country} cuisine` : "",
    "african recipes",
    recipe?.name || "",
  ].filter(Boolean);

  const unique = [
    ...new Set(parts.map((p) => String(p).trim().toLowerCase()).filter(Boolean)),
  ];
  return unique.slice(0, 24).join(", ");
}
