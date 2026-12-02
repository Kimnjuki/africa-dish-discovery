import { CookMode } from "@/components/recipe/CookMode";
import type { CookableRecipe } from "@/types/content";
import { resolveCookSession } from "@/lib/resolveCookSession";

/**
 * Platform-wide Start Cooking entry for maps, pantry, featured cards, etc.
 * Always opens the same Preparation Checklist → transition → guided CookMode.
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

  const session = resolveCookSession(recipe);
  if (!session) return null;

  return (
    <CookMode
      recipeName={session.recipeName}
      steps={session.steps}
      ingredients={session.ingredients}
      equipment={session.equipment}
      prepTasks={session.prepTasks}
      baseServings={session.baseServings}
      country={session.country}
      recipeId={session.recipeId}
      dishId={session.dishId}
      regionId={session.regionId}
      onClose={() => onClose()}
    />
  );
};

export default CookingPopup;
