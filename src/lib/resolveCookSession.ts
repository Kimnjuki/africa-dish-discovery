import { getDishCookingPage } from "@/content/dishCooking";
import type { DishCookingPage } from "@/content/dishCooking/types";
import type { CookableRecipe, IngredientValue, StepValue } from "@/types/content";
import { resolveDishCookingPage } from "@/lib/dishCookingFromRecipe";
import { dishCookingIngredients, dishCookingSteps } from "@/lib/dishCookingAdapter";
import type { InferredEquipment } from "@/lib/inferRecipeEquipment";

export type CookSession = {
  page: DishCookingPage;
  recipeName: string;
  steps: StepValue[];
  ingredients: IngredientValue[];
  equipment: InferredEquipment[];
  prepTasks: string[];
  baseServings: number;
  country?: string;
  recipeId?: string | null;
  dishId?: string | null;
  regionId?: string | null;
};

/**
 * Single source of truth for Start Cooking across recipe pages, maps, pantry, etc.
 * Always prefers curated dish cooking pages, otherwise synthesizes a full checklist page.
 */
export function resolveCookSession(
  recipe: CookableRecipe | null | undefined,
  opts?: {
    slug?: string | null;
    regionName?: string | null;
    nativeName?: string | null;
    phonetic?: string | null;
    curated?: DishCookingPage | null;
  }
): CookSession | null {
  if (!recipe?.name) return null;

  const slug = opts?.slug || recipe.slug;
  const curated = opts?.curated ?? getDishCookingPage(slug) ?? getDishCookingPage(recipe.slug);
  const page = resolveDishCookingPage(
    slug,
    recipe,
    {
      regionName: opts?.regionName,
      nativeName: opts?.nativeName,
      phonetic: opts?.phonetic,
    },
    curated
  );
  if (!page) return null;

  return {
    page,
    recipeName: page.hero.name || recipe.name,
    steps: dishCookingSteps(page),
    ingredients: dishCookingIngredients(page),
    equipment: page.equipment || [],
    prepTasks: page.mise_en_place?.checklist || [],
    baseServings: page.quick_facts?.servings || recipe.servings || 4,
    country: page.hero.country || recipe.country || undefined,
    recipeId: recipe.id ?? null,
    dishId: (recipe as CookableRecipe & { dish_id?: string | null }).dish_id ?? null,
    regionId: (recipe as CookableRecipe & { region_id?: string | null }).region_id ?? null,
  };
}
