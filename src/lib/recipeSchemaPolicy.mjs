/**
 * Shared Recipe JSON-LD rules for the React schema tag and prerender shells.
 * Ratings are emitted only from real review volume. Cuisine always names Africa.
 */

/** Google review markup needs a genuine sample. Below this, show stars in the UI only. */
export const MIN_SCHEMA_RATING_COUNT = 5;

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
