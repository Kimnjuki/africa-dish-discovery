/**
 * Near-duplicate recipe slugs that must collapse to one indexable URL.
 *
 * Pattern: cookbook import created `/recipe/{slug}-egypt-mina` alongside
 * `/recipe/{slug}`. Both self-canonicalized → GSC "chose different canonical".
 * Winner = shorter base slug; loser 301s + drops from sitemap.
 */

/** @type {Array<[string, string]>} [loserSlug, winnerSlug] */
export const EGYPT_MINA_ALIAS_PAIRS = [
  ["ahi-crudo-on-taameya-egypt-mina", "ahi-crudo-on-taameya"],
  ["baladi-bread-egypt-mina", "baladi-bread"],
  ["black-tahina-egypt-mina", "black-tahina"],
  ["crispy-chickpeas-egypt-mina", "crispy-chickpeas"],
  ["dukkah-flatbread-egypt-mina", "dukkah-flatbread"],
  ["everyday-egyptian-rice-egypt-mina", "everyday-egyptian-rice"],
  ["feteer-with-ishta-egypt-mina", "feteer-with-ishta"],
  ["freekeh-tabbouli-egypt-mina", "freekeh-tabbouli"],
  ["fresh-fava-bean-bessara-egypt-mina", "fresh-fava-bean-bessara"],
  ["ful-medames-egypt-mina", "ful-medames"],
  ["grilled-octopus-with-ful-medames-egypt-mina", "grilled-octopus-with-ful-medames"],
  ["halloumi-and-watermelon-salad-egypt-mina", "halloumi-and-watermelon-salad"],
  ["koshari-egypt-mina", "koshari"],
  ["lobster-mango-salad-egypt-mina", "lobster-mango-salad"],
  ["middle-eastern-waldorf-egypt-mina", "middle-eastern-waldorf"],
  ["mixed-pickles-egypt-mina", "mixed-pickles"],
  ["molokhia-bouillabaisse-egypt-mina", "molokhia-bouillabaisse"],
  ["om-ali-egypt-mina", "om-ali"],
  ["pickled-eggplant-egypt-mina", "pickled-eggplant"],
  ["pumpkin-red-lentil-soup-egypt-mina", "pumpkin-red-lentil-soup"],
  ["pumpkin-seed-tahina-egypt-mina", "pumpkin-seed-tahina"],
  ["salata-baladi-egypt-mina", "salata-baladi"],
  ["sayadeya-rice-egypt-mina", "sayadeya-rice"],
  ["smoked-beet-cream-egypt-mina", "smoked-beet-cream"],
  ["smoky-baba-ghanoush-egypt-mina", "smoky-baba-ghanoush"],
  ["taameya-egypt-mina", "taameya"],
  ["tahina-egypt-mina", "tahina"],
  ["turkey-hawawshi-egypt-mina", "turkey-hawawshi"],
  ["tzatziki-egypt-mina", "tzatziki"],
];

/**
 * Extra near-duplicates that split impressions (GSC).
 * Keep injera → one URL: /recipe/injera owns enrichment + top query demand.
 * @type {Array<[string, string]>}
 */
export const EXTRA_RECIPE_ALIAS_PAIRS = [
  ["ethiopian-injera", "injera"],
  // Country-suffixed duplicate of the indexable lemonade recipe (GSC alternate/canonical).
  ["algerian-lemonade-algeria", "algerian-lemonade"],
  // Near-duplicate Cape Verdean stews splitting crawl/index (GSC crawled-not-indexed).
  ["cachupa-cape-verde", "cachupa"],
  ["cachupa-cape-verdean-cape-verde", "cachupa"],
  ["cachupa-cape-verdean-national", "cachupa"],
  // Morocco / chickpea near-duplicates (GSC Excluded by noindex on losers).
  ["rfissa-morocco", "rfissa-marocaine-lentil"],
  ["roasted-chickpeas", "crispy-chickpeas"],
  ["zobo-nigeria", "zobo-drink-nigeria"],
];

/** @type {Array<[string, string]>} */
export const RECIPE_ALIAS_PAIRS = [...EGYPT_MINA_ALIAS_PAIRS, ...EXTRA_RECIPE_ALIAS_PAIRS];

/** @type {Map<string, string>} */
const loserToWinner = new Map(RECIPE_ALIAS_PAIRS);

/** Slugs that must not appear in sitemaps (losers). */
export const RECIPE_SITEMAP_EXCLUDES = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));

/** True when slug is a cookbook import artefact that should not be indexable. */
export function isEgyptMinaSlug(slug) {
  return String(slug || "")
    .trim()
    .toLowerCase()
    .endsWith("-egypt-mina");
}

/**
 * @param {string} slug
 * @returns {string} canonical recipe slug
 */
export function canonicalRecipeSlug(slug) {
  const s = String(slug || "").trim();
  if (!s) return s;
  return loserToWinner.get(s) || s;
}

/**
 * @param {string} slug
 * @returns {string | null} winner slug when this slug should 301, else null
 */
export function recipeAliasRedirectTarget(slug) {
  const s = String(slug || "").trim();
  if (!s) return null;
  return loserToWinner.get(s) || null;
}

/** Nginx map lines: /recipe/loser → /recipe/winner */
export function listRecipeAliasRedirectPaths() {
  return RECIPE_ALIAS_PAIRS.map(([loser, winner]) => [
    `/recipe/${loser}`,
    `/recipe/${winner}`,
  ]);
}
