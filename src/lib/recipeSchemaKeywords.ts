import { buildRecipeKeywords as buildRecipeKeywordsJs } from "./recipeSchemaKeywords.mjs";

export function buildRecipeKeywords(recipe: {
  name?: string | null;
  country?: string | null;
  ethnic_group?: string | null;
  tags?: unknown;
  dietary_tags?: unknown;
  ingredients?: unknown;
  occasion_tags?: unknown;
  local_names?: unknown;
  original_name_native?: string | null;
}): string {
  return buildRecipeKeywordsJs(recipe);
}
