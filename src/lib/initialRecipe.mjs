/**
 * Recipe data embedded in the prerendered shell, so RecipeDetail can render at once
 * instead of showing a skeleton while it re-fetches what the HTML already contains.
 * Written by scripts/prerender-seo.mjs, read by RecipeDetail.tsx, which still
 * refreshes from the database afterwards.
 */
import { canonicalRecipeSlug } from "./recipeSlugAliases.mjs";

export const INITIAL_RECIPE_ID = "lq-recipe-data";

/**
 * Columns the recipe page reads. Everything here ends up in public HTML, so never add
 * internal columns (created_by, rights_notes, diet_claims_verified_by).
 */
export const INITIAL_RECIPE_COLUMNS = [
  "id", "slug", "name", "country", "continent", "is_african", "category", "cuisine_type",
  "summary", "brief_description", "history", "history_sources", "image_url",
  "ingredients", "steps", "servings", "difficulty",
  "prep_time", "cook_time", "prep_time_minutes", "cook_time_minutes", "passive_time_minutes", "total_time_minutes",
  "calories", "protein", "carbs", "fats",
  "tags", "dietary_tags", "occasion_tags", "allergen_tags", "diet_claims_verified",
  "safety_notes", "heat_level", "heat_profile", "umami_level", "item_type", "variant_type", "geo_scope",
  "world_equivalent_dish", "cultural_heritage_status", "global_rank_taste_atlas", "carbon_footprint_score",
  "is_verified_authentic", "verification_status", "trust_badge",
  "status", "noindex", "content_rights_status", "published_at", "created_at", "updated_at",
  "dish_id", "region_id",
];

/** Embedded joins, matching the select in RecipeDetail.tsx. */
export const INITIAL_RECIPE_JOINS =
  "dishes(original_name_native,primary_tribe_ethnicity,region,phonetic_spelling),regions(name)";

/** `<script>` tag for the shell. `<` is escaped so recipe text can never close the tag. */
export function initialRecipeScript(row, rating = null) {
  const recipe = {};
  for (const key of [...INITIAL_RECIPE_COLUMNS, "dishes", "regions"]) {
    if (row[key] != null) recipe[key] = row[key];
  }
  const data = rating?.count > 0 ? { recipe, rating: { average: rating.average, count: rating.count } } : { recipe };
  return `<script type="application/json" id="${INITIAL_RECIPE_ID}">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

/** Embedded data for `slug`, or null when this page was not opened from that recipe's shell. */
export function readInitialRecipe(slug) {
  if (!slug || typeof document === "undefined") return null;
  try {
    const text = document.getElementById(INITIAL_RECIPE_ID)?.textContent;
    if (!text) return null;
    const data = JSON.parse(text);
    if (!data?.recipe?.id || canonicalRecipeSlug(data.recipe.slug) !== canonicalRecipeSlug(slug)) return null;
    const recipe = { dishes: null, regions: null };
    for (const key of INITIAL_RECIPE_COLUMNS) recipe[key] = null;
    return { recipe: Object.assign(recipe, data.recipe), rating: data.rating || null };
  } catch {
    return null;
  }
}
