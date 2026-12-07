/**
 * GSC Soft 404 sources that need an explicit one-hop 301 (truncations, orphans).
 * Kept outside the prerender-generated dish map so deploy fixes don't wait on a
 * full Supabase prerender run.
 *
 * @type {Array<[string, string]>} [fromPath, toPath]
 */
export const SOFT404_PATH_REDIRECTS = [
  // Truncated crawl of poisson-salé-aux-bananes-gabon
  ["/dish/poisson-sal", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/story/poisson-sal", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/dish/poisson-sale", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/story/poisson-sale", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/dish/poisson-sale-aux-bananes-gabon", "/recipe/poisson-salé-aux-bananes-gabon"],
  ["/story/poisson-sale-aux-bananes-gabon", "/recipe/poisson-salé-aux-bananes-gabon"],

  // GSC "Crawled – not indexed" truncations (Nov–Dec 2026)
  ["/dish/deutsch-s", "/recipe/deutsch-südwest-kaffee-namibia"],
  ["/story/deutsch-s", "/recipe/deutsch-südwest-kaffee-namibia"],
  ["/dish/thier", "/recipe/thieré-mauritanien-mauritania"],
  ["/story/thier", "/recipe/thieré-mauritanien-mauritania"],
  ["/dish/bissap-burkinab", "/recipe/bissap-burkinabé-burkina-faso"],
  ["/story/bissap-burkinab", "/recipe/bissap-burkinabé-burkina-faso"],
  ["/dish/blabl", "/recipe/blablá-sao-tome-and-principe"],
  ["/story/blabl", "/recipe/blablá-sao-tome-and-principe"],
  ["/dish/boulettes-de-poisson-s", "/recipe/boulettes-de-poisson-séché-chad"],
  ["/story/boulettes-de-poisson-s", "/recipe/boulettes-de-poisson-séché-chad"],
  ["/dish/poulet-kedjenou-guin", "/recipe/poulet-kedjenou-guinée-guinea"],
  ["/story/poulet-kedjenou-guin", "/recipe/poulet-kedjenou-guinée-guinea"],

  // Encyclopedia-only slugs that should consolidate to cookable recipes
  ["/dish/shakshuka", "/recipe/chakchouka-algeria"],
  ["/story/shakshuka", "/recipe/chakchouka-algeria"],
  ["/dish/t-mali", "/recipe/to-okra-sauce-mali"],
  ["/story/t-mali", "/recipe/to-okra-sauce-mali"],

  // One-hop past near-duplicate recipe aliases (avoid dish→loser→winner chains)
  ["/dish/cachupa-cape-verde", "/recipe/cachupa"],
  ["/story/cachupa-cape-verde", "/recipe/cachupa"],
  ["/dish/cachupa-cape-verdean-national", "/recipe/cachupa"],
  ["/story/cachupa-cape-verdean-national", "/recipe/cachupa"],
  ["/dish/cachupa-cape-verdean-cape-verde", "/recipe/cachupa"],
  ["/story/cachupa-cape-verdean-cape-verde", "/recipe/cachupa"],
];

/**
 * Paths that should hard-404 (no close replacement). Prefer real 404/410 over
 * a 200 + noindex homepage shell (Google Soft 404 / crawled-not-indexed).
 * @type {string[]}
 */
export const SOFT404_HARD_NOT_FOUND = [
  "/dish/borscht-soup",
  "/story/borscht-soup",
  "/recipe/borscht-soup",
  // Non-African leftover encyclopedia shells
  "/dish/mansaf-jordan",
  "/story/mansaf-jordan",
  "/recipe/mansaf-jordan",
];
