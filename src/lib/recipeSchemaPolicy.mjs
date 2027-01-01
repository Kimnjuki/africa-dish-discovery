/**
 * Shared Recipe JSON-LD rules for the React schema tag and prerender shells.
 * Ratings are emitted only from real review volume. Cuisine always names Africa.
 */

/** Google review markup needs a genuine sample. Emit aggregateRating once a recipe
 * has at least one real approved review — never invent ratings for SEO. */
export const MIN_SCHEMA_RATING_COUNT = 1;

/**
 * Short HowToStep.name for Guided Recipes / GSC.
 * Google rejects empty names and discourages non-descriptive "Step 1" labels.
 * @param {unknown} text
 * @param {number} [index]
 * @returns {string}
 */
export function howToStepName(text, index = 0) {
  const clean = String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:step\s*)?\d+[:.)\-]\s*/i, "")
    .replace(/^step\s+\d+\s*[:.)\-]?\s*/i, "");
  if (!clean) return `Cooking step ${index + 1}`;
  // Keep the complete leading sentence: arbitrary character limits can produce
  // misleading HowToStep.name values that end mid-phrase in structured data.
  const first = clean.split(/(?<=[.!?])\s+/)[0] || clean;
  return first.replace(/[.]+$/, "");
}

/**
 * Never emit Recipe JSON-LD without a non-empty name (GSC: Missing field "name").
 * @param {unknown} name
 * @param {unknown} [slug]
 * @returns {string}
 */
export function recipeSchemaName(name, slug) {
  const fromName = String(name || "").trim();
  if (fromName) return fromName;
  const fromSlug = String(slug || "")
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return fromSlug || "African recipe";
}

/**
 * @param {{ country?: string|null, cuisine_type?: string|null }} recipe
 * @returns {string[]}
 */
export function recipeCuisineValues(recipe) {
  const values = [];
  const cuisine = String(recipe?.cuisine_type || "").trim();
  const country = String(recipe?.country || "").trim();
  if (cuisine) values.push(cuisine);
  if (country && country.toLowerCase() !== cuisine.toLowerCase()) values.push(country);
  if (!values.some((value) => value.toLowerCase() === "african")) values.push("African");
  return values;
}

const CATEGORY_RULES = [
  [/\bmain\b(?!.*stew)/i, "Main Course"],
  [/drink|beverage|dairy/i, "Drink"],
  [/porridge/i, "Porridge"],
  [/soup/i, "Soup"],
  [/stew/i, "Stew"],
  [/dessert|confection|sweet/i, "Dessert"],
  [/bread/i, "Bread"],
  [/salad/i, "Salad"],
  [/sauce/i, "Sauce"],
  [/condiment/i, "Condiment"],
  [/appeti[sz]er|light bites/i, "Appetizer"],
  [/breakfast/i, "Breakfast"],
  [/snack|street food/i, "Snack"],
  [/setting the table/i, "Appetizer"],
  [/\bsides?\b|staple|grain/i, "Side Dish"],
  [/pastry/i, "Pastry"],
];

/**
 * Site categories come from several imports ("Main Stews", "Snack / Street", "Setting the Table").
 * Search engines get one plain meal type instead.
 * @param {unknown} category
 * @returns {string}
 */
export function recipeCategoryValue(category) {
  const value = String(category || "").trim();
  return CATEGORY_RULES.find(([re]) => re.test(value))?.[1] || "Main Course";
}

/**
 * @param {{ average?: number, count?: number }|null|undefined} rating
 * @returns {Record<string, unknown>|null}
 */
export function schemaAggregateRating(rating) {
  const count = Number(rating?.count) || 0;
  const average = Number(rating?.average) || 0;
  if (count < MIN_SCHEMA_RATING_COUNT || average <= 0) return null;
  return {
    "@type": "AggregateRating",
    ratingValue: Number(average.toFixed(2)),
    ratingCount: count,
    reviewCount: count,
    bestRating: 5,
    worstRating: 1,
  };
}
