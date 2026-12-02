export type InferredEquipment = {
  name: string;
  why?: string;
  required?: boolean;
};

type InferInput = {
  name?: string | null;
  summary?: string | null;
  brief?: string | null;
  ingredientsText?: string;
  stepsText?: string;
  cookMinutes?: number | null;
  prepMinutes?: number | null;
};

/**
 * Infer kitchen equipment from recipe signals so prep checklists
 * are dish-aware instead of always "Dutch oven + wooden spoon".
 */
export function inferRecipeEquipment(input: InferInput): InferredEquipment[] {
  const blob = [
    input.name,
    input.summary,
    input.brief,
    input.ingredientsText,
    input.stepsText,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const cookMin = input.cookMinutes ?? 0;
  const noCook = cookMin === 0 && !/\b(simmer|boil|fry|roast|bake|grill|sauté|saute|sear)\b/i.test(blob);

  const out: InferredEquipment[] = [];
  const add = (name: string, why?: string, required = true) => {
    if (out.some((e) => e.name.toLowerCase() === name.toLowerCase())) return;
    out.push({ name, why, required });
  };

  // Yogurt / labne draining
  if (/\b(labne|labneh|strained yogurt|drain(?:ing)? the whey|cheesecloth)\b/.test(blob)) {
    add("Fine-mesh strainer or colander", "Holds the yogurt while whey drains.");
    add("Cheesecloth or clean kitchen towel", "Line the strainer so whey can drip through.");
    add("Deep bowl", "Catches the whey under the strainer.");
    add("Refrigerator space", "Labne thickens as it drains cold, usually overnight.");
    return out;
  }

  // Baking
  if (/\b(oven|bake|roast|sheet pan|baking)\b/.test(blob)) {
    add("Oven");
    add("Baking sheet or roasting pan");
  }

  // Grill
  if (/\b(grill|braai|nyama choma|barbecue|bbq)\b/.test(blob)) {
    add("Grill or braai", "Direct heat for searing and charring.");
    add("Tongs");
  }

  // Blender / processor
  if (/\b(blend|blender|food processor|puree|purée|smoothie)\b/.test(blob)) {
    add("Blender or food processor");
  }

  // Mortar / spice
  if (/\b(mortar|pestle|pound|crush(?:ed)? spices|pilau masala)\b/.test(blob)) {
    add("Mortar and pestle or spice grinder", undefined, false);
  }

  // Frying
  if (/\b(deep[- ]?fry|fritter|akara|puff puff)\b/.test(blob)) {
    add("Deep pot or Dutch oven", "For safe oil depth when frying.");
    add("Slotted spoon or spider");
    add("Thermometer or wooden-chopstick heat test", undefined, false);
  }

  // Steaming / rice
  if (/\b(steam|couscous|fufu|ugali|rice|pilau|jollof)\b/.test(blob)) {
    add("Heavy pot with a tight-fitting lid");
    add("Wooden spoon or rice paddle");
  }

  // Cutting / general prep
  if (/\b(chop|dice|slice|mince|onion|garlic|ginger|herb)\b/.test(blob) || !noCook) {
    add("Sharp knife");
    add("Cutting board");
  }

  // Default cookware when heat is involved
  if (!noCook) {
    add("Cooking pot or pan with lid");
    add("Stirring spoon");
    add("Measuring cups and spoons", "Keep ratios consistent when scaling.", false);
  } else {
    // Cold prep / assembly
    add("Mixing bowl");
    add("Whisk or spoon");
    add("Measuring cups and spoons", undefined, false);
  }

  // Cap list length for mobile checklists
  return out.slice(0, 8);
}

/** Detect cookbook stub methods that need a synthesized cook path. */
export function isStubMethodText(text: string | null | undefined): boolean {
  if (!text) return true;
  const t = text.trim().toLowerCase();
  if (t.length < 24) return true;
  return /follow recipe method as written|see (the )?cookbook|refer to (the )?book|as written in/.test(t);
}
