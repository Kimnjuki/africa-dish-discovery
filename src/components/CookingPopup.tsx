import { CookMode } from "@/components/recipe/CookMode";
import type { CookableRecipe } from "@/types/content";
import { resolveDishCookingPage, resolveCookSteps } from "@/lib/dishCookingFromRecipe";
import { dishCookingIngredients, dishCookingSteps } from "@/lib/dishCookingAdapter";

/**
 * Platform-wide Start Cooking entry for maps, pantry, featured cards, etc.
 * Routes into the same Preparation Checklist + guided CookMode as recipe pages.
 */
const CookingPopup = ({
  recipe,
  isOpen,
  onClose,
}: {
  recipe: CookableRecipe | null;
  isOpen: boolean;
  onClose: () => void;
}) => {
  if (!isOpen || !recipe) return null;

  const page = resolveDishCookingPage(recipe.slug, recipe);
  const ingredients = page ? dishCookingIngredients(page) : recipe.ingredients;
  const steps = page
    ? dishCookingSteps(page)
    : resolveCookSteps(null, recipe.steps, recipe.ingredients);

  return (
    <CookMode
      recipeName={page?.hero.name || recipe.name}
      steps={steps}
      ingredients={ingredients}
      equipment={page?.equipment || null}
      baseServings={page?.quick_facts?.servings || recipe.servings || 4}
      country={page?.hero.country || recipe.country || undefined}
      recipeId={recipe.id}
      onClose={() => onClose()}
    />
  );
};

export default CookingPopup;
