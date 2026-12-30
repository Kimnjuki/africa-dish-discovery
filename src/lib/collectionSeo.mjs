/**
 * Collection meta descriptions long enough for Bing/Google snippets.
 * Used when DB seo_description/intro is only the collection title.
 */

/** @type {Record<string, { title: string, description: string }>} */
export const COLLECTION_SEO = {
  "dishes-with-no-chilli": {
    title: "African Dishes with No Chilli",
    description:
      "Mild African recipes without chilli: comforting stews, rice plates, and family dishes you can cook when you want flavour without heat.",
  },
  "recipes-from-the-sahel": {
    title: "Recipes from the Sahel",
    description:
      "Sahel cooking from Mali, Niger, Chad, Burkina Faso, and Mauritania: millet, rice, grilled meats, and desert-market stews with authentic steps.",
  },
  "one-pot-dinners-under-30-minutes": {
    title: "One-Pot African Dinners under 30 Minutes",
    description:
      "Weeknight African dinners you can finish in one pot in about 30 minutes: rice, beans, greens, and quick stews with pantry-friendly substitutions.",
  },
  "street-food-you-can-make-at-home": {
    title: "African Street Food You Can Make at Home",
    description:
      "Make African street food at home: suya, mandazi, puff-puff, bunny chow, urojo, and grilled snacks with market-style seasoning and home-kitchen steps.",
  },
  "cook-with-millet-fonio-sorghum": {
    title: "Cook with Millet, Fonio, or Sorghum",
    description:
      "African recipes built on millet, fonio, and sorghum: porridges, couscous-style grains, and gluten-free staples with soaking, steaming, and serving notes.",
  },
  "ramadan-iftar": {
    title: "Ramadan Iftar Ideas",
    description:
      "African iftar plates for Ramadan: light soups, dates-friendly dishes, grilled meats, and shareable rice meals to break the fast with family.",
  },
  "eid-celebration": {
    title: "Eid Celebration Table",
    description:
      "Festive African Eid recipes: jollof and other rice plates, grilled meats, couscous, and sweets for a generous holiday table with make-ahead tips.",
  },
  "christmas-african-feast": {
    title: "Christmas African Feast",
    description:
      "Plan a Christmas African feast with holiday stews, rice or swallow, braai-style mains, and make-ahead sides from Kenya, Nigeria, and Ethiopia.",
  },
  "independence-day-cookout": {
    title: "Independence Day Cookout",
    description:
      "Grill-forward African Independence Day menus: nyama choma, suya, braai sides, and fresh salads such as kachumbari or chakalaka for a holiday cookout.",
  },
  "back-to-school-meal-prep": {
    title: "Back-to-School African Meal Prep",
    description:
      "Batch-cook African meal prep for busy school weeks: stews, bean pots, and freezer-friendly dinners that reheat with rice, chapati, or quick ugali.",
  },
};

/**
 * Hand-written title for a collection stored in the database.
 * @param {string} slug
 * @param {string|null} [stored]
 * @returns {string}
 */
export function collectionSeoTitle(slug, stored = "") {
  if (stored) return stored;
  const mapped = COLLECTION_SEO[slug]?.title;
  return mapped ? `${mapped} | LadhaQuest` : "";
}

/**
 * @param {string} slug
 * @param {string} [current]
 * @returns {string}
 */
export function collectionSeoDescription(slug, current = "") {
  const mapped = COLLECTION_SEO[slug]?.description;
  if (mapped) return mapped;
  return String(current || "").trim();
}
