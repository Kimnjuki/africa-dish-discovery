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

  // Morocco pack / GSC noindex leftovers → canonical cookable recipes
  ["/dish/rfissa-morocco", "/recipe/rfissa-marocaine-lentil"],
  ["/story/rfissa-morocco", "/recipe/rfissa-marocaine-lentil"],
  ["/recipe/rfissa-morocco", "/recipe/rfissa-marocaine-lentil"],
  ["/dish/roasted-chickpeas", "/recipe/crispy-chickpeas"],
  ["/story/roasted-chickpeas", "/recipe/crispy-chickpeas"],
  ["/recipe/roasted-chickpeas", "/recipe/crispy-chickpeas"],
  // Keep /recipe/{slug} indexable; only dish/story aliases hop to the recipe.
  ["/dish/amlou-morocco", "/recipe/amlou-morocco"],
  ["/story/amlou-morocco", "/recipe/amlou-morocco"],
  ["/dish/stuffed-sardines-morocco", "/recipe/stuffed-sardines-morocco"],
  ["/story/stuffed-sardines-morocco", "/recipe/stuffed-sardines-morocco"],
  ["/dish/vegetable-tagine-morocco", "/recipe/vegetable-tagine-morocco"],
  ["/story/vegetable-tagine-morocco", "/recipe/vegetable-tagine-morocco"],
  ["/dish/kefta-mkaouara-morocco", "/recipe/kefta-mkaouara-morocco"],
  ["/story/kefta-mkaouara-morocco", "/recipe/kefta-mkaouara-morocco"],
  ["/dish/chorba-morocco", "/recipe/chorba-morocco"],
  ["/story/chorba-morocco", "/recipe/chorba-morocco"],
  ["/dish/nous-nous-morocco", "/recipe/nous-nous-morocco"],
  ["/story/nous-nous-morocco", "/recipe/nous-nous-morocco"],
  ["/dish/fish-chermoula-morocco", "/recipe/fish-chermoula-morocco"],
  ["/story/fish-chermoula-morocco", "/recipe/fish-chermoula-morocco"],
  ["/dish/chicken-preserved-lemon-olives-tagine-morocco", "/recipe/chicken-preserved-lemon-olives-tagine-morocco"],
  ["/story/chicken-preserved-lemon-olives-tagine-morocco", "/recipe/chicken-preserved-lemon-olives-tagine-morocco"],

  // African drink aliases from GSC Excluded-by-noindex
  ["/dish/ginger-beer-liberia", "/recipe/liberian-ginger-beer"],
  ["/story/ginger-beer-liberia", "/recipe/liberian-ginger-beer"],
  ["/recipe/ginger-beer-liberia", "/recipe/liberian-ginger-beer"],
  ["/dish/dolo-burkina-faso", "/recipe/millet-beer-burkina-faso"],
  ["/story/dolo-burkina-faso", "/recipe/millet-beer-burkina-faso"],
  ["/recipe/dolo-burkina-faso", "/recipe/millet-beer-burkina-faso"],
  ["/dish/lotoko-drc", "/recipe/palm-wine-central-africa"],
  ["/story/lotoko-drc", "/recipe/palm-wine-central-africa"],
  ["/recipe/lotoko-drc", "/recipe/palm-wine-central-africa"],

  // GSC crawled-not-indexed African recipe slug variants
  ["/dish/miyan-kuka-baobab-leaf-soup-nigeria-north", "/recipe/miyan-kuka-baobab-soup-nigeria"],
  ["/story/miyan-kuka-baobab-leaf-soup-nigeria-north", "/recipe/miyan-kuka-baobab-soup-nigeria"],
  ["/recipe/miyan-kuka-baobab-leaf-soup-nigeria-north", "/recipe/miyan-kuka-baobab-soup-nigeria"],
  ["/dish/puff-puff-nigeria", "/recipe/puff-puff-african-doughnuts"],
  ["/story/puff-puff-nigeria", "/recipe/puff-puff-african-doughnuts"],
  ["/recipe/puff-puff-nigeria", "/recipe/puff-puff-african-doughnuts"],
  ["/dish/yam-pottage-asaro-nigeria", "/recipe/yam-porridge-asaro-nigeria"],
  ["/story/yam-pottage-asaro-nigeria", "/recipe/yam-porridge-asaro-nigeria"],
  ["/recipe/yam-pottage-asaro-nigeria", "/recipe/yam-porridge-asaro-nigeria"],
  ["/dish/ofada-stew-nigeria", "/recipe/ofada-stew-ayamase-green"],
  ["/story/ofada-stew-nigeria", "/recipe/ofada-stew-ayamase-green"],
  ["/recipe/ofada-stew-nigeria", "/recipe/ofada-stew-ayamase-green"],
  ["/dish/fufu-and-egusi-soup-nigeria", "/recipe/fufu-and-egusi-soup"],
  ["/story/fufu-and-egusi-soup-nigeria", "/recipe/fufu-and-egusi-soup"],
  ["/recipe/fufu-and-egusi-soup-nigeria", "/recipe/fufu-and-egusi-soup"],

  // Truncations from noindex / crawled-not-indexed reports
  ["/dish/arroz-com-feij", "/recipe/arroz-com-feijão-de-oleo-de-palma-angola"],
  ["/story/arroz-com-feij", "/recipe/arroz-com-feijão-de-oleo-de-palma-angola"],
  ["/dish/bol-renvers", "/recipe/bol-renversé-mauritius"],
  ["/story/bol-renvers", "/recipe/bol-renversé-mauritius"],
  ["/dish/yassa-b", "/recipe/yassa-poulet-senegal"],
  ["/story/yassa-b", "/recipe/yassa-poulet-senegal"],

  ["/dish/zobo-nigeria", "/recipe/zobo-drink-nigeria"],
  ["/story/zobo-nigeria", "/recipe/zobo-drink-nigeria"],
  ["/recipe/zobo-nigeria", "/recipe/zobo-drink-nigeria"],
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
