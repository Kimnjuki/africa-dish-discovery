import { nextInRotation } from "./seoTitle.mjs";

/** Every public collection, in the order the collections hub lists them. */
export const COLLECTION_LINKS = [
  ["ramadan-iftar", "Ramadan iftar ideas"],
  ["eid-celebration", "Eid celebration table"],
  ["christmas-african-feast", "Christmas African feast"],
  ["independence-day-cookout", "Independence Day cookout"],
  ["back-to-school-meal-prep", "Back-to-school meal prep"],
  ["cook-with-millet-fonio-sorghum", "Cook with millet, fonio, and sorghum"],
  ["dishes-with-no-chilli", "Dishes with no chilli"],
  ["recipes-from-the-sahel", "Recipes from the Sahel"],
  ["street-food-you-can-make-at-home", "Street food you can make at home"],
  ["one-pot-dinners-under-30-minutes", "One-pot dinners under 30 minutes"],
].map(([slug, label]) => ({ slug, label, href: `/collections/${slug}` }));

/**
 * @param {string} slug
 * @param {number} [count]
 */
export function moreCollections(slug, count = 4) {
  return nextInRotation(COLLECTION_LINKS, COLLECTION_LINKS.findIndex((c) => c.slug === slug), count);
}
