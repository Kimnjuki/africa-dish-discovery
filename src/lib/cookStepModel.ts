import type { IngredientValue, StepValue } from "@/types/content";
import { isLooseItem } from "@/types/content";
import { ingredientToText, prepareIngredientLine, stepToText } from "@/lib/recipeUnits";
import { matchIngredientIndexes, parseDurationSeconds } from "@/lib/cookModeHelpers";
import { isNonCookingStepText } from "@/lib/inferRecipeEquipment";

export type CookStep = {
  stepNumber: number;
  phaseLabel?: string;
  title?: string;
  instruction: string;
  sensoryCue?: string;
  proTip?: string;
  commonMistake?: string;
  checkpoint?: string;
  heat?: string;
  timerSeconds: number | null;
  timerLabel?: string;
  /** Scaled display strings for ingredients used in this step */
  stepIngredientLabels: string[];
  mediaUrl?: string | null;
};

export type StepMediaMap = Record<number, string>;

const PHASE_BUCKETS = [
  { re: /\b(soak|marinate|prep|chop|slice|dice|measure|gather|mise)\b/i, label: "Prep" },
  { re: /\b(toast|sauté|saute|fry|sear|brown|aromatic|onion|garlic|spice)\b/i, label: "Aromatics & heat" },
  { re: /\b(simmer|boil|stew|braise|cook|steam|bake|roast|grill)\b/i, label: "Cook" },
  { re: /\b(rest|cool|serve|plate|garnish|finish|season to taste)\b/i, label: "Finish & serve" },
];

function inferPhaseLabel(text: string, index: number, total: number): string {
  for (const b of PHASE_BUCKETS) {
    if (b.re.test(text)) return b.label;
  }
  if (total <= 1) return "Method";
  if (index === 0) return "Prep";
  if (index >= total - 1) return "Finish";
  return "Cook";
}

function inferTitle(instruction: string, stepNumber: number): string {
  const clean = instruction.replace(/\s+/g, " ").trim();
  if (!clean) return `Step ${stepNumber}`;
  const first = clean.split(/(?<=[.!?])\s+/)[0] || clean;
  if (first.length <= 56) return first.replace(/\.$/, "");
  return `${first.slice(0, 53).trim()}…`;
}

function readStepIngredients(
  step: StepValue,
  allLabels: string[],
  instruction: string
): string[] {
  if (isLooseItem(step)) {
    const raw = (step as { step_ingredients?: unknown; ingredients?: unknown }).step_ingredients
      ?? (step as { ingredients?: unknown }).ingredients;
    if (Array.isArray(raw) && raw.length) {
      return raw
        .map((item) => {
          if (typeof item === "string") return item;
          if (item && typeof item === "object") {
            const o = item as { display_override?: string; name?: string; ingredient?: string };
            return o.display_override || o.name || o.ingredient || "";
          }
          return "";
        })
        .filter(Boolean);
    }
  }
  return matchIngredientIndexes(instruction, allLabels).map((i) => allLabels[i]).filter(Boolean);
}

/** Normalize recipes.steps JSON (strings or rich objects) into cook-mode cards. */
export function buildCookSteps(opts: {
  steps: StepValue[] | null | undefined;
  ingredients?: IngredientValue[] | null;
  multiplier?: number;
  stepMedia?: StepMediaMap;
}): CookStep[] {
  const list = Array.isArray(opts.steps) ? opts.steps : [];
  const mult = opts.multiplier ?? 1;
  const allLabels = Array.isArray(opts.ingredients)
    ? opts.ingredients.map((ing) => prepareIngredientLine(ing, mult, "original")).filter(Boolean)
    : [];

  const filtered = list.filter((step) => {
    const instruction = stepToText(step).trim();
    return Boolean(instruction) && !isNonCookingStepText(instruction);
  });

  return filtered
    .map((step, i) => {
      const instruction = stepToText(step).trim();

      const loose = isLooseItem(step) ? step : null;
      const explicitTimer = (() => {
        if (!loose) return null;
        const raw =
          (loose as { timer_seconds?: number }).timer_seconds ??
          loose.duration ??
          loose.time;
        const n = typeof raw === "number" ? raw : Number(raw);
        return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
      })();

      const timerSeconds = explicitTimer ?? parseDurationSeconds(instruction);
      const tips = Array.isArray(loose?.tips) ? loose!.tips!.filter(Boolean) : [];
      const proTip =
        (loose as { pro_tip?: string } | null)?.pro_tip ||
        (loose as { tip?: string } | null)?.tip ||
        tips[0] ||
        undefined;
      const sensoryCue =
        (loose as { sensory_cue?: string } | null)?.sensory_cue ||
        (loose as { sensoryCue?: string } | null)?.sensoryCue ||
        undefined;
      const phaseLabel =
        (loose as { phase_label?: string } | null)?.phase_label ||
        (loose as { phaseLabel?: string } | null)?.phaseLabel ||
        inferPhaseLabel(instruction, i, filtered.length);
      const title =
        (typeof loose?.title === "string" && loose.title) ||
        (typeof (loose as { name?: string } | null)?.name === "string"
          ? (loose as { name?: string }).name
          : undefined) ||
        inferTitle(instruction, i + 1);
      const mediaUrl =
        opts.stepMedia?.[i + 1] ||
        opts.stepMedia?.[i] ||
        (typeof (loose as { image?: string } | null)?.image === "string"
          ? (loose as { image?: string }).image
          : null) ||
        (typeof (loose as { image_url?: string } | null)?.image_url === "string"
          ? (loose as { image_url?: string }).image_url
          : null) ||
        null;
      const timerLabel =
        (loose as { timer_label?: string } | null)?.timer_label ||
        (timerSeconds ? `Step ${i + 1} timer` : undefined);
      const commonMistake =
        (loose as { common_mistake?: string } | null)?.common_mistake ||
        (loose as { commonMistake?: string } | null)?.commonMistake ||
        undefined;
      const checkpoint =
        (loose as { checkpoint?: string } | null)?.checkpoint || undefined;
      const heat = (loose as { heat?: string } | null)?.heat || undefined;

      const cookStep: CookStep = {
        stepNumber: i + 1,
        phaseLabel,
        title,
        instruction,
        sensoryCue: sensoryCue || undefined,
        proTip: proTip || undefined,
        commonMistake: commonMistake || undefined,
        checkpoint: checkpoint || undefined,
        heat: heat || undefined,
        timerSeconds: timerSeconds || undefined,
        timerLabel: timerLabel || undefined,
        stepIngredientLabels: readStepIngredients(step, allLabels, instruction),
        mediaUrl: mediaUrl || undefined,
      };
      return cookStep;
    })
    .filter((s): s is CookStep => s != null);
}

export function scaledIngredientLabels(
  ingredients: IngredientValue[] | null | undefined,
  multiplier: number
): string[] {
  if (!Array.isArray(ingredients)) return [];
  return ingredients.map((ing) => prepareIngredientLine(ing, multiplier, "original")).filter(Boolean);
}

export function ingredientRawLines(ingredients: IngredientValue[] | null | undefined): string[] {
  if (!Array.isArray(ingredients)) return [];
  return ingredients.map(ingredientToText).filter(Boolean);
}
