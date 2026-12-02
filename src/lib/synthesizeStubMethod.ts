import type { StepValue } from "@/types/content";
import { isNonCookingStepText, isStubMethodText } from "@/lib/inferRecipeEquipment";

type SynthInput = {
  name?: string | null;
  summary?: string | null;
  brief?: string | null;
  ingredientsText?: string;
};

function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);
}

function looksInstructional(s: string): boolean {
  return /^(get|add|heat|place|put|stir|mix|cook|roast|bake|grill|fry|drain|line|spoon|transfer|season|pat|ensure|fold|pour|bring|simmer|blend|whisk|serve|remove|let|keep|refrigerate|cover)\b/i.test(
    s
  ) || /\b(until|then|over (?:medium|high|low) heat|in a (?:pan|pot|bowl))\b/i.test(s);
}

/** Known technique rebuilders when cookbook rows only say "follow the book". */
function techniqueTemplate(blob: string): StepValue[] | null {
  if (/\b(labne|labneh|strained yogurt|drain(?:ing)? the whey)\b/i.test(blob)) {
    return [
      {
        step: 1,
        title: "Set up the strainer",
        phase_label: "Prep",
        instruction:
          "Line a fine-mesh strainer or colander with a double layer of cheesecloth (or a clean kitchen towel) and set it over a deep bowl.",
      },
      {
        step: 2,
        title: "Add the yogurt",
        phase_label: "Prep",
        instruction:
          "Spoon the plain whole-milk yogurt into the lined strainer. Fold the cloth over the top so it is covered.",
      },
      {
        step: 3,
        title: "Drain until thick",
        phase_label: "Rest",
        instruction:
          "Refrigerate and let the whey drain until the yogurt is thick, creamy labne — typically 8–24 hours. Longer draining makes a firmer spread.",
        timer_seconds: 8 * 60 * 60,
        timer_label: "Drain (overnight)",
      },
      {
        step: 4,
        title: "Finish & store",
        phase_label: "Finish",
        instruction:
          "Transfer the labne to a clean container. Season with salt if you like, drizzle with olive oil to serve, and keep refrigerated.",
        sensory_cue: "It should mound on a spoon and taste tangier than the yogurt you started with.",
      },
    ];
  }

  if (/\b(blister(?:ed)?|cherry tomato)/i.test(blob) && /\b(tomato|pan|oil)\b/i.test(blob)) {
    return [
      {
        step: 1,
        title: "Dry the tomatoes",
        phase_label: "Prep",
        instruction:
          "Pat the cherry tomatoes dry. Removing surface moisture keeps oil splatters down when they hit the hot pan.",
      },
      {
        step: 2,
        title: "Heat the pan",
        phase_label: "Cook",
        instruction:
          "Set a wide skillet over medium-high heat with a thin film of oil until the oil shimmers.",
        heat: "medium-high",
      },
      {
        step: 3,
        title: "Blister the tomatoes",
        phase_label: "Cook",
        instruction:
          "Add the tomatoes in a single layer. Cook without moving them much until skins blister and some burst, about 2–4 minutes. Shake once, then finish 1–2 minutes more.",
        sensory_cue: "Skins char in spots and juices smell sweet-tart.",
      },
      {
        step: 4,
        title: "Season & serve",
        phase_label: "Finish",
        instruction:
          "Season with salt. Spoon over fish, chicken, vegetables, or anything that needs a bright summer accent. Serve warm.",
      },
    ];
  }

  if (/\b(kachumbari|tomato.?onion salad|fresh salsa)\b/i.test(blob)) {
    return [
      {
        step: 1,
        title: "Chop the vegetables",
        phase_label: "Prep",
        instruction: "Dice tomato and onion finely. Chop chilli and coriander if using.",
      },
      {
        step: 2,
        title: "Dress & rest",
        phase_label: "Finish",
        instruction: "Toss with salt, lemon or lime, and a little oil. Rest 5–10 minutes so juices mingle, then serve fresh.",
      },
    ];
  }

  if (/\bchile oil\b|\bchili oil\b|\baleppo pepper\b/i.test(blob) && /\boil\b/i.test(blob)) {
    return [
      {
        step: 1,
        title: "Load the jar",
        phase_label: "Prep",
        instruction:
          "Put the Aleppo pepper (or red pepper flakes), minced garlic, and salt in a heatproof glass pint jar.",
      },
      {
        step: 2,
        title: "Heat the oil",
        phase_label: "Cook",
        instruction:
          "In a small saucepan over medium heat, warm the oil until it shimmers — about 350°F / 177°C on an instant-read thermometer.",
        heat: "medium",
        sensory_cue: "The oil surface shimmers; don’t let it smoke.",
      },
      {
        step: 3,
        title: "Pour & infuse",
        phase_label: "Cook",
        instruction:
          "Pour the hot oil slowly into the jar (it will bubble vigorously). Stir to combine the pepper, garlic, and salt.",
        common_mistake: "Pouring too fast can make the jar overflow as it foams.",
      },
      {
        step: 4,
        title: "Cool & store",
        phase_label: "Finish",
        instruction:
          "Let cool at room temperature, then refrigerate for up to a month. Spoon over rice, potatoes, grilled fish, meat, or koshari.",
      },
    ];
  }

  return null;
}

/**
 * When recipe.steps are cookbook stubs ("follow as written in …"),
 * rebuild a usable guided method from the summary / known techniques.
 */
export function synthesizeStubMethod(
  input: SynthInput,
  currentSteps: { instruction?: string }[] | string[] | null | undefined
): StepValue[] | null {
  const stepsArr = Array.isArray(currentSteps) ? currentSteps : [];
  const asText = (s: (typeof stepsArr)[number]) =>
    typeof s === "string" ? s : String(s?.instruction || "");
  const cookingOnly = stepsArr.filter((s) => !isNonCookingStepText(asText(s)));
  const creditsLeaked = cookingOnly.length < stepsArr.length;
  const stub =
    stepsArr.length === 0 ||
    stepsArr.every((s) => isStubMethodText(asText(s)));

  const blob = [input.name, input.summary, input.brief, input.ingredientsText]
    .filter(Boolean)
    .join(" ");

  // Full stub, credits leaked, empty method, or a single dense technique paragraph.
  const singleDense =
    cookingOnly.length === 1 && asText(cookingOnly[0]).length > 160;
  if (stub || creditsLeaked || cookingOnly.length === 0 || singleDense) {
    const fromTechnique = techniqueTemplate(blob);
    if (fromTechnique) return fromTechnique;
  }

  if (!stub && !creditsLeaked && cookingOnly.length > 0) return null;
  if (!stub && (creditsLeaked || cookingOnly.length === 0)) {
    // Keep real kitchen steps only; cookStepModel also filters as a safety net.
    if (!cookingOnly.length) return null;
    return cookingOnly.map((s, i) => ({
      step: i + 1,
      instruction: asText(s).trim(),
    }));
  }

  const source = `${input.summary || ""} ${input.brief || ""}`.trim();
  if (!source) return null;

  const instructional = sentences(source).filter(looksInstructional).slice(0, 6);
  if (instructional.length >= 2) {
    return instructional.map((instruction, i) => ({
      step: i + 1,
      title: i === 0 ? "Start" : i === instructional.length - 1 ? "Finish" : `Step ${i + 1}`,
      phase_label: i === 0 ? "Prep" : i === instructional.length - 1 ? "Finish" : "Method",
      instruction: instruction.replace(/\s+/g, " ").trim(),
    }));
  }

  // Last resort: one honest overview step from the summary so cook mode is never a dead end.
  if (source.length > 40) {
    return [
      {
        step: 1,
        title: `Make ${input.name || "this dish"}`,
        phase_label: "Method",
        instruction: sentences(source)[0] || source.slice(0, 280),
        pro_tip:
          "This recipe was imported with a placeholder method. Follow the overview above and taste as you go.",
      },
    ];
  }

  return null;
}

/** Build technique-aware prep tasks for the checklist (beyond ingredient lines). */
export function buildPrepTasks(input: {
  name?: string | null;
  summary?: string | null;
  brief?: string | null;
  ingredientLabels?: string[];
  equipmentNames?: string[];
  needsHeat?: boolean;
}): string[] {
  const blob = `${input.name || ""} ${input.summary || ""} ${input.brief || ""}`.toLowerCase();
  const tasks: string[] = [];

  if (/\b(labne|labneh)\b/.test(blob)) {
    tasks.push("Chill the yogurt if it has been sitting out");
    tasks.push("Line the strainer with cheesecloth over a deep bowl");
    tasks.push("Clear fridge space for overnight draining");
    return tasks;
  }

  if (/\bblister|\bcherry tomatoes?\b/.test(blob)) {
    tasks.push("Pat tomatoes dry so they blister instead of steam");
    tasks.push("Set a wide skillet within reach");
    tasks.push("Have salt ready for finishing");
    return tasks;
  }

  if ((input.equipmentNames || []).length) {
    tasks.push(`Set out: ${(input.equipmentNames || []).slice(0, 3).join(", ")}`);
  }

  // Prep cues from ingredients (chop/dice/soak) — not a full duplicate of the ingredient list.
  for (const label of (input.ingredientLabels || []).slice(0, 8)) {
    if (/\b(chop|dice|slice|mince|soak|marinate|crush|grate|peel)\b/i.test(label)) {
      tasks.push(`Prep: ${label}`);
    }
  }

  tasks.push(
    input.needsHeat
      ? "Read the first two steps before you turn on the heat"
      : "Read through the method once before you start"
  );
  tasks.push("Clear the counter and wash your hands");

  return [...new Set(tasks)].slice(0, 8);
}
