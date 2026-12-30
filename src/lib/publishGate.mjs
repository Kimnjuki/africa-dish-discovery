/**
 * Proposed quality gate for indexable recipes. Plain JS so the prerender build and the app can share it.
 * Nothing is enforced until PUBLISH_GATE_ENFORCED is switched on with the owner's approval.
 */

export const PUBLISH_GATE_ENFORCED = false;

export const PUBLISH_GATE_RULES = {
  minSteps: 4,
  minIngredients: 4,
  /** Share of ingredient lines that must state an amount. */
  minQuantityShare: 0.6,
  /** Below this average a method reads as an outline. */
  minWordsPerStep: 7,
  /** Share of ingredients the method must mention, so the method is specific to the dish. */
  minIngredientMention: 0.25,
};

/**
 * Genuinely simple preparations (a tea, a hibiscus drink) that may pass with fewer steps or ingredients.
 * Each entry needs an editor's reason: { "<slug>": "<why this recipe is complete as written>" }.
 * @type {Record<string, string>}
 */
export const SIMPLE_RECIPE_EXCEPTIONS = {};

const QUANTITY = /(\d|[½⅓⅔¼¾⅛]|\b(one|two|three|four|five|six|half|pinch|handful|bunch|knob|sprig|a few|dash|splash)\b)/i;
const TO_TASTE = /\b(to taste|as needed|for (frying|deep frying|serving|garnish|garnishing|greasing|dusting)|optional)\b|^(salt|water|ice|oil|black pepper|pepper|salt and (black )?pepper)$/i;
const STOCK_IMAGE = /unsplash\.com|pexels\.com|pixabay\.com|og-image\.jpg/;

function itemText(item) {
  if (typeof item === "string") return item.trim();
  if (!item || typeof item !== "object") return "";
  // Same reading as the prerender build: the stored line wins, and "1 piece" is a parser placeholder.
  const direct = String(item.text || item.instruction || item.description || item.display || item.display_text || item.raw_text || "").trim();
  if (direct) return direct;
  const name = String(item.name || item.ingredient || item.item || "").trim();
  const qty = String(item.quantity ?? item.amount ?? "").trim();
  const unit = String(item.unit || "").trim();
  if (!qty || !name || (/^(pieces?|unit)$/i.test(unit) && Number(qty) === 1)) return name;
  return `${qty} ${unit} ${name}`.replace(/\s+/g, " ").trim();
}

/** @param {unknown} value @returns {string[]} */
export function gateList(value) {
  return Array.isArray(value) ? value.map(itemText).filter(Boolean) : [];
}

/** @param {unknown} ingredients @returns {number} 0..1 */
export function quantityShare(ingredients) {
  // "Salt to taste" is a complete instruction, so it is left out of the count.
  const counted = gateList(ingredients).filter((l) => QUANTITY.test(l) || !TO_TASTE.test(l));
  return counted.length ? counted.filter((l) => QUANTITY.test(l)).length / counted.length : 0;
}

/** Sources a reader could look up. Internal research sheets and photo credits do not count. */
export function namedSources(sources) {
  return (Array.isArray(sources) ? sources : []).filter(
    (s) => s && typeof s === "object" && s.type !== "internal_research_db" && s.type !== "image" &&
      (Boolean(s.title) || /^https?:\/\//.test(String(s.url || ""))),
  );
}

/** @param {unknown} steps */
export function methodKey(steps) {
  return gateList(steps).join("|").toLowerCase().replace(/\s+/g, " ");
}

const FILLER = new Set(["fresh", "dried", "ground", "chopped", "sliced", "large", "small", "medium", "cups", "tablespoon", "tablespoons", "teaspoon", "teaspoons", "tbsp", "taste", "optional", "pieces", "with", "about", "whole", "finely", "into", "cloves"]);
function mentionShare(ingredients, method) {
  const body = method.toLowerCase();
  let total = 0, hit = 0;
  for (const line of ingredients) {
    const words = (line.toLowerCase().match(/\p{L}{4,}/gu) || []).filter((w) => !FILLER.has(w));
    if (!words.length) continue;
    total++;
    if (words.some((w) => body.includes(w.replace(/(es|s)$/, "")))) hit++;
  }
  return total ? hit / total : 1;
}

/**
 * @param {{ slug?: string|null, ingredients?: unknown, steps?: unknown, image_url?: string|null, history_sources?: unknown }} recipe
 * @param {{ duplicateMethod?: boolean, wrongImage?: boolean, hasTraffic?: boolean }} [context]
 * @returns {{ pass: boolean, indexable: boolean, failures: string[], exception: string }}
 */
export function evaluatePublishGate(recipe, context = {}) {
  const R = PUBLISH_GATE_RULES;
  const steps = gateList(recipe?.steps);
  const ingredients = gateList(recipe?.ingredients);
  const method = steps.join(" ");
  const exception = SIMPLE_RECIPE_EXCEPTIONS[recipe?.slug || ""] || "";
  const failures = [];
  if (!exception && steps.length < R.minSteps) failures.push("few_steps");
  if (!exception && ingredients.length < R.minIngredients) failures.push("few_ingredients");
  if (quantityShare(recipe?.ingredients) < R.minQuantityShare) failures.push("missing_quantities");
  if (context.duplicateMethod) failures.push("duplicate_method");
  else if (steps.length && method.split(/\s+/).length / steps.length < R.minWordsPerStep) failures.push("outline_method");
  else if (steps.length && mentionShare(ingredients, method) < R.minIngredientMention) failures.push("generic_method");
  // No image is acceptable. A stock or unrelated photo is not.
  if (context.wrongImage || STOCK_IMAGE.test(String(recipe?.image_url || ""))) failures.push("stock_or_wrong_image");
  if (!namedSources(recipe?.history_sources).length) failures.push("no_named_source");
  const pass = failures.length === 0;
  return { pass, indexable: pass || Boolean(context.hasTraffic), failures, exception };
}

/**
 * Slugs the owner has approved for noindex after reviewing output/t02-recipe-quality-worklist.csv.
 * A fixed list keeps the prerendered page, the sitemap and the app in agreement, and carries
 * decisions a single page cannot make alone (duplicate methods, search traffic).
 * @type {Set<string>}
 */
export const APPROVED_GATE_EXCLUSIONS = new Set();

/** True only when the gate is enforced and this recipe was approved for exclusion. */
export function publishGateBlocks(slug) {
  return PUBLISH_GATE_ENFORCED && APPROVED_GATE_EXCLUSIONS.has(String(slug || ""));
}
