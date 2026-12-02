import type { DishCookingPage, DishCookingStep } from "@/content/dishCooking/types";
import type { CookableRecipe, IngredientValue, StepValue } from "@/types/content";
import { isLooseItem } from "@/types/content";
import { ingredientToText, prepareIngredientLine, stepToText } from "@/lib/recipeUnits";
import { parseDurationSeconds } from "@/lib/cookModeHelpers";
import { buildCookSteps } from "@/lib/cookStepModel";

/**
 * Synthesize a full dish-cooking page payload from any recipe row.
 * Curated content (e.g. Kenyan Pilau) still wins via getDishCookingPage;
 * this makes the same UX structure available platform-wide.
 */
export function buildDishCookingPageFromRecipe(
  recipe: CookableRecipe & {
    heat_profile?: string | null;
    history?: string | null;
    local_names?: string[] | null;
    ethnic_group?: string | null;
    occasion_tags?: string[] | null;
    allergen_tags?: string[] | null;
    dietary_tags?: string[] | null;
    safety_notes?: string | null;
    world_equivalent_dish?: string | null;
    cultural_significance?: string | null;
  },
  extras?: {
    regionName?: string | null;
    nativeName?: string | null;
    phonetic?: string | null;
  }
): DishCookingPage {
  const servings = recipe.servings || 4;
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  const stepsRaw = Array.isArray(recipe.steps) ? recipe.steps : [];
  const cookSteps = buildCookSteps({
    steps: stepsRaw,
    ingredients,
    multiplier: 1,
  });

  const ingredientItems = ingredients.map((ing, i) => {
    const text = prepareIngredientLine(ing, 1, "original") || ingredientToText(ing);
    const name =
      typeof ing === "string"
        ? ing
        : ing.name || ing.ingredient || ing.item || text || `Ingredient ${i + 1}`;
    return {
      name: String(name),
      quantity: isLooseItem(ing) ? ing.quantity ?? ing.amount : undefined,
      unit: isLooseItem(ing) ? ing.unit : undefined,
      display_text: text || String(name),
      preparation_note: isLooseItem(ing) ? ing.notes : undefined,
      is_optional: Boolean(isLooseItem(ing) && (ing.optional || false)),
      sort_order: i + 1,
    };
  });

  const steps: DishCookingStep[] = cookSteps.map((s) => {
    const raw = stepsRaw[s.stepNumber - 1];
    const durationFromField =
      isLooseItem(raw) && raw.timer_seconds
        ? Number(raw.timer_seconds)
        : null;
    const seconds =
      s.timerSeconds ||
      (Number.isFinite(durationFromField) && durationFromField! > 0
        ? Math.round(durationFromField!)
        : parseDurationSeconds(s.instruction));

    return {
      step_number: s.stepNumber,
      title: s.title || `Step ${s.stepNumber}`,
      phase: s.phaseLabel || "Method",
      instruction: s.instruction,
      duration_minutes: seconds ? Math.max(1, Math.round(seconds / 60)) : undefined,
      timer: seconds
        ? { label: s.timerLabel || `Step ${s.stepNumber}`, seconds, auto_start_prompt: seconds >= 120 }
        : null,
      heat: s.heat,
      ingredients_used: s.stepIngredientLabels,
      sensory_cues: s.sensoryCue
        ? { look: s.sensoryCue }
        : undefined,
      pro_tip: s.proTip,
      common_mistake: s.commonMistake,
      checkpoint: s.checkpoint,
      image: s.mediaUrl ? { file_path: s.mediaUrl } : undefined,
    };
  });

  // Generic mise checklist derived from ingredients (kitchen-ready for every dish).
  const mise = ingredientItems.slice(0, 12).map((item) => {
    const label = item.display_text || item.name;
    return `Prep: ${label}`;
  });
  if (steps.length) {
    mise.push("Read the first two steps before you turn on the heat");
    mise.push("Set out measuring tools and a clean tasting spoon");
  }

  const tips: string[] = [];
  if (recipe.cuisine_type) tips.push(`Serve as part of a ${recipe.cuisine_type} meal.`);
  if (recipe.world_equivalent_dish) {
    tips.push(`Texture reference: similar to ${recipe.world_equivalent_dish}.`);
  }
  tips.push("Taste and adjust salt and heat at the end — village and city versions vary.");
  tips.push("Cool leftovers within 1–2 hours; refrigerate and reheat until piping hot.");

  return {
    slug: recipe.slug || "recipe",
    seo: undefined,
    hero: {
      name: recipe.name,
      tagline: recipe.brief_description || undefined,
      summary: recipe.summary || recipe.brief_description || undefined,
      country: recipe.country || undefined,
      region: extras?.regionName || recipe.region || undefined,
      cuisine_type: recipe.cuisine_type || undefined,
      category: recipe.category || undefined,
      badges: [
        recipe.difficulty ? String(recipe.difficulty) : null,
        recipe.is_african ? "African kitchen" : null,
      ].filter(Boolean) as string[],
      image: recipe.image_url ? { file_path: recipe.image_url, alt: recipe.name } : undefined,
    },
    quick_facts: {
      prep_time_minutes: recipe.prep_time_minutes ?? recipe.prep_time ?? undefined,
      cook_time_minutes: recipe.cook_time_minutes ?? recipe.cook_time ?? undefined,
      total_time_minutes:
        (recipe.prep_time_minutes ?? recipe.prep_time ?? 0) +
          (recipe.cook_time_minutes ?? recipe.cook_time ?? 0) || undefined,
      servings,
      difficulty: recipe.difficulty || undefined,
      heat_level: recipe.heat_level ?? undefined,
      heat_profile: recipe.heat_profile || undefined,
    },
    dietary_and_allergen_badges: {
      dietary_tags: recipe.dietary_tags || [],
      allergen_tags: recipe.allergen_tags || [],
      occasion_tags: recipe.occasion_tags || [],
      safety_notes: recipe.safety_notes || undefined,
    },
    story_and_culture: {
      original_name_native: extras?.nativeName || recipe.local_names?.[0] || undefined,
      phonetic_spelling: extras?.phonetic || undefined,
      primary_tribe_ethnicity: recipe.ethnic_group || undefined,
      cultural_significance: recipe.cultural_significance || undefined,
      world_equivalent_dish: recipe.world_equivalent_dish || undefined,
      history_short: recipe.history || undefined,
    },
    ingredients: {
      base_servings: servings,
      groups: [
        {
          group_label: "Ingredients",
          items: ingredientItems,
        },
      ],
    },
    equipment: [
      { name: "Cooking pot or pan with lid", required: true },
      { name: "Knife and chopping board", required: true },
      { name: "Stirring spoon", required: true },
      { name: "Measuring tools", why: "Keep ratios consistent when scaling.", required: false },
    ],
    mise_en_place: {
      title: "Get ready before you start",
      checklist:
        mise.length > 0
          ? mise
          : ["Gather all ingredients", "Read the method once before cooking"],
    },
    steps: { items: steps },
    troubleshooting: [
      {
        problem: "Dish tastes flat",
        cause: "Under-seasoned or spices not bloomed",
        fix: "Salt in stages and cook aromatics until fragrant before adding liquids.",
      },
      {
        problem: "Texture is off (too wet or dry)",
        cause: "Liquid ratio or lid timing",
        fix: "Add a splash of hot water if dry; simmer uncovered briefly if too wet.",
      },
      {
        problem: "Burning on the bottom",
        cause: "Heat too high or thin cookware",
        fix: "Lower the heat, stir the base, and use a heavier pot next time.",
      },
    ],
    variations: [],
    serving_and_storage: {
      serving_suggestions: tips.slice(0, 2),
      storage: {
        cooling: "Cool within 1–2 hours of cooking.",
        fridge: "Store covered in the fridge and eat within 2–3 days.",
        reheating: "Reheat until piping hot throughout; only reheat once when possible.",
      },
    },
    nutrition:
      recipe.calories != null || recipe.protein != null
        ? {
            per_serving: {
              calories: recipe.calories ?? undefined,
              protein_g: recipe.protein ?? undefined,
              carbs_g: recipe.carbs ?? undefined,
              fats_g: recipe.fats ?? undefined,
            },
            is_estimate: true,
            disclaimer: "Estimated values when available on the recipe record.",
          }
        : undefined,
  };
}

/** Prefer curated page; otherwise synthesize from recipe row. */
export function resolveDishCookingPage(
  slug: string | null | undefined,
  recipe: CookableRecipe | null | undefined,
  extras?: {
    regionName?: string | null;
    nativeName?: string | null;
    phonetic?: string | null;
  },
  curated?: DishCookingPage | null
): DishCookingPage | null {
  if (curated) return curated;
  if (!recipe?.name) return null;
  return buildDishCookingPageFromRecipe(recipe, extras);
}

/** Ensure steps used in CookMode are rich objects for every recipe. */
export function resolveCookSteps(
  curatedSteps: StepValue[] | null | undefined,
  recipeSteps: StepValue[] | null | undefined,
  ingredients: IngredientValue[] | null | undefined
): StepValue[] {
  if (curatedSteps && curatedSteps.length) return curatedSteps;
  const built = buildCookSteps({ steps: recipeSteps, ingredients, multiplier: 1 });
  return built.map((s) => ({
    step: s.stepNumber,
    title: s.title,
    phase_label: s.phaseLabel,
    instruction: s.instruction,
    timer_seconds: s.timerSeconds || undefined,
    timer_label: s.timerLabel,
    sensory_cue: s.sensoryCue,
    pro_tip: s.proTip,
    common_mistake: s.commonMistake,
    checkpoint: s.checkpoint,
    heat: s.heat,
    step_ingredients: s.stepIngredientLabels.map((label) => ({ display_override: label })),
    image: s.mediaUrl || undefined,
  }));
}
