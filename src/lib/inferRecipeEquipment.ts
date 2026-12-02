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

const HEAT_RE =
  /\b(simmer|boil|fry|roast|bake|grill|sauté|saute|sear|blister|skillet|pan[- ]?fry|stir[- ]?fry|braise|steam|toast|char|oven|heat the|hot pan|medium[- ]high|over (?:medium|high|low) heat)\b/i;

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
  const hasHeatSignal = HEAT_RE.test(blob);
  const noCook = cookMin === 0 && !hasHeatSignal;

  const out: InferredEquipment[] = [];
  const add = (name: string, why?: string, required = true) => {
    if (out.some((e) => e.name.toLowerCase() === name.toLowerCase())) return;
    out.push({ name, why, required });
  };

  // Chile / chili oil
  if (/\b(chile oil|chili oil|aleppo pepper)\b/.test(blob) && /\boil\b/.test(blob)) {
    add("Heatproof glass jar", "Holds the pepper and garlic while hot oil is poured over.");
    add("Small saucepan", "For heating the oil to shimmering.");
    add("Instant-read thermometer", "Aim for about 350°F / 177°C.", false);
    add("Long spoon", "Stir safely after pouring the hot oil.");
    return out;
  }

  // Yogurt / labne draining
  if (/\b(labne|labneh|strained yogurt|drain(?:ing)? the whey|cheesecloth)\b/.test(blob)) {
    add("Fine-mesh strainer or colander", "Holds the yogurt while whey drains.");
    add("Cheesecloth or clean kitchen towel", "Line the strainer so whey can drip through.");
    add("Deep bowl", "Catches the whey under the strainer.");
    add("Refrigerator space", "Labne thickens as it drains cold, usually overnight.");
    return out;
  }

  // Quick blister / hot skillet condiments
  if (/\b(blister|skillet|hot pan|cherry tomato)\b/.test(blob) && hasHeatSignal) {
    add("Wide skillet or sauté pan", "Needs surface area so food blisters, not steams.");
    add("Spatula or tongs");
    add("Kitchen towel or paper towels", "Pat produce dry before it hits hot oil.", false);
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
  if (/\b(deep[- ]?fry|fritter|akara|puff puff|oil for frying)\b/.test(blob)) {
    add("Deep pot or Dutch oven", "For safe oil depth when frying.");
    add("Slotted spoon or spider");
    add("Thermometer or wooden-chopstick heat test", undefined, false);
  }

  // Steaming / rice / staples
  if (/\b(steam|couscous|fufu|ugali|rice|pilau|jollof|biryani)\b/.test(blob)) {
    add("Heavy pot with a tight-fitting lid");
    add("Wooden spoon or rice paddle");
  }

  // Cutting / general prep
  if (/\b(chop|dice|slice|mince|onion|garlic|ginger|herb|tomato)\b/.test(blob) || !noCook) {
    add("Sharp knife");
    add("Cutting board");
  }

  // Default cookware when heat is involved
  if (!noCook) {
    if (!out.some((e) => /skillet|pot|pan|dutch|grill|oven|baking/i.test(e.name))) {
      add("Cooking pot or pan with lid");
    }
    add("Stirring spoon");
    add("Measuring cups and spoons", "Keep ratios consistent when scaling.", false);
  } else {
    add("Mixing bowl");
    add("Whisk or spoon");
    add("Measuring cups and spoons", undefined, false);
  }

  return out.slice(0, 8);
}

/** Detect cookbook stub methods that need a synthesized cook path. */
export function isStubMethodText(text: string | null | undefined): boolean {
  if (!text) return true;
  const t = text.trim().toLowerCase();
  if (t.length < 24) return true;
  return /follow recipe method as written|see (the )?cookbook|refer to (the )?book|as written in/.test(t);
}

const COOK_ACTION_RE =
  /\b(add|heat|pour|stir|mix|cook|simmer|boil|fry|roast|bake|grill|drain|line|spoon|transfer|season|pat|fold|bring|blend|whisk|serve|remove|refrigerate|cover|warm|chop|dice|slice|mince|put|place|combine|toast|infuse)\b/i;

/**
 * Cookbook back-matter (acknowledgments, bios, publisher promos) sometimes
 * got parsed as recipe steps. Drop those so cook mode stays kitchen-only.
 */
export function isNonCookingStepText(text: string | null | undefined): boolean {
  if (!text) return true;
  const raw = text.trim();
  if (!raw) return true;
  const t = raw.toLowerCase();

  if (
    /\b(thank you|thanks to|special thanks|big thanks|i would like to thank|acknowledg|this book would never|writing this book|life of a chef|mina group|photo shoot|liaising the project|words alone|born in cairo|james beard|television personality|culinary and business vision|who.?s who of food|opened egypt up to me|support and expertise of the|discover your next great read|sneak peeks|book recommendations|favorite authors|little,? brown|agenting the book|copyediting|proofreading|food styling|prop styling|based writer who has collaborated)\b/i.test(
      raw
    )
  ) {
    return true;
  }

  // Short promo / title-like lines with no cook action
  if (raw.length < 80 && !COOK_ACTION_RE.test(raw) && /\b(read|author|book|discover|newsletter|follow)\b/i.test(t)) {
    return true;
  }

  // Long credit/bio paragraphs with no cook actions
  if (
    raw.length > 160 &&
    !COOK_ACTION_RE.test(raw) &&
    /\b(chef|restaurant|colleague|mentor|cookbook|team|award|parents|wife|sons)\b/i.test(t)
  ) {
    return true;
  }

  return false;
}
