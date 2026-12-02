import type { DishCookingPage } from "@/content/dishCooking/types";
import type { IngredientValue, StepValue } from "@/types/content";

function formatSensory(cues?: {
  look?: string;
  smell?: string;
  sound?: string;
  touch?: string;
}): string | undefined {
  if (!cues) return undefined;
  const parts = [
    cues.look && `Look: ${cues.look}`,
    cues.smell && `Smell: ${cues.smell}`,
    cues.sound && `Sound: ${cues.sound}`,
    cues.touch && `Touch: ${cues.touch}`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

/** Flatten grouped ingredients into cookable IngredientValue list. */
export function dishCookingIngredients(page: DishCookingPage): IngredientValue[] {
  const out: IngredientValue[] = [];
  for (const group of page.ingredients.groups) {
    for (const item of group.items) {
      out.push({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        notes: [item.display_text !== item.name ? item.display_text : null, item.preparation_note]
          .filter(Boolean)
          .join(" — ") || undefined,
        optional: item.is_optional,
      });
    }
  }
  return out;
}

/** Convert content steps into rich StepValue objects for CookMode. */
export function dishCookingSteps(page: DishCookingPage): StepValue[] {
  return page.steps.items.map((s) => ({
    step: s.step_number,
    title: s.title,
    phase_label: s.phase,
    instruction: s.instruction,
    timer_seconds: s.timer?.seconds,
    timer_label: s.timer?.label,
    sensory_cue: formatSensory(s.sensory_cues),
    pro_tip: s.pro_tip,
    common_mistake: s.common_mistake,
    checkpoint: s.checkpoint,
    heat: s.heat,
    step_ingredients: (s.ingredients_used || []).map((name) => ({ display_override: name })),
    image: s.image?.file_path,
  }));
}

/** Flat display lines for overview ingredient checklist (grouped). */
export function dishCookingIngredientRows(page: DishCookingPage) {
  return page.ingredients.groups.map((g) => ({
    group: g.group_label,
    items: g.items.map((item) => ({
      text: item.display_text,
      note: item.preparation_note,
      optional: Boolean(item.is_optional),
      substitutions: item.substitutions || [],
      diy: item.diy_blend,
      link: item.link_recipe_slug,
    })),
  }));
}
