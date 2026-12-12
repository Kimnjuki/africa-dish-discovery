/**
 * GSC Soft 404 sources that need an explicit one-hop 301 (truncations, orphans).
 * Kept outside the prerender-generated dish map so deploy fixes don't wait on a
 * full Supabase prerender run.
 *
 * @type {Array<[string, string]>} [fromPath, toPath]
 */
export const SOFT404_PATH_REDIRECTS = [
  // Truncated crawl of poisson-salé-aux-bananes-gabon → ASCII canonical (one hop)
  ["/dish/poisson-", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/story/poisson-", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/dish/poisson-sal", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/story/poisson-sal", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/dish/poisson-sale", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/story/poisson-sale", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/dish/poisson-sale-aux-bananes-gabon", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/story/poisson-sale-aux-bananes-gabon", "/recipe/poisson-sale-aux-bananes-gabon"],
  ["/recipe/poisson-salé-aux-bananes-gabon", "/recipe/poisson-sale-aux-bananes-gabon"],

  // GSC truncations → ASCII recipe winners (avoid accent double-hop)
  ["/dish/deutsch-s", "/recipe/deutsch-sudwest-kaffee-namibia"],
  ["/story/deutsch-s", "/recipe/deutsch-sudwest-kaffee-namibia"],
  ["/dish/thier", "/recipe/thiere-mauritanien-mauritania"],
  ["/story/thier", "/recipe/thiere-mauritanien-mauritania"],
  ["/dish/bissap-burkinab", "/recipe/bissap-burkinabe-burkina-faso"],
  ["/story/bissap-burkinab", "/recipe/bissap-burkinabe-burkina-faso"],
  ["/dish/blabl", "/recipe/blabla-sao-tome-and-principe"],
  ["/story/blabl", "/recipe/blabla-sao-tome-and-principe"],
  ["/dish/boulettes-de-poisson-s", "/recipe/boulettes-de-poisson-seche-chad"],
  ["/story/boulettes-de-poisson-s", "/recipe/boulettes-de-poisson-seche-chad"],
  ["/dish/poulet-", "/recipe/poulet-kedjenou-guinee-guinea"],
  ["/story/poulet-", "/recipe/poulet-kedjenou-guinee-guinea"],
  ["/dish/poulet-kedjenou-guin", "/recipe/poulet-kedjenou-guinee-guinea"],
  ["/story/poulet-kedjenou-guin", "/recipe/poulet-kedjenou-guinee-guinea"],

  // Encyclopedia-only slugs that should consolidate to cookable recipes
  ["/dish/shakshuka", "/recipe/chakchouka-algeria"],
  ["/story/shakshuka", "/recipe/chakchouka-algeria"],

  // Bing Webmaster query-variant / mangled-slug consolidations (Dec 2026)
  ["/recipe/ad-m-soup-togo", "/recipe/ademe-soup-togo"],
  ["/dish/ad-m-soup-togo", "/recipe/ademe-soup-togo"],
  ["/story/ad-m-soup-togo", "/recipe/ademe-soup-togo"],
  ["/recipe/ademe-togo", "/recipe/ademe-soup-togo"],
  ["/dish/ademe-togo", "/recipe/ademe-soup-togo"],
  ["/recipe/ademe-dessi-togo", "/recipe/ademe-soup-togo"],
  ["/recipe/poulet-byciclette-burkina-faso", "/recipe/poulet-bicyclette-burkina-faso"],
  ["/dish/poulet-byciclette-burkina-faso", "/recipe/poulet-bicyclette-burkina-faso"],
  ["/recipe/chakcouta-algeria", "/recipe/chakchouka-algeria"],
  ["/dish/chakcouta", "/recipe/chakchouka-algeria"],
  ["/recipe/chakcouta", "/recipe/chakchouka-algeria"],
  ["/recipe/ranon-ampango-madagascar", "/recipe/ranonpango-madagascar"],
  ["/dish/ranon-ampango-madagascar", "/recipe/ranonpango-madagascar"],
  ["/recipe/mullah-robe-sudan", "/recipe/mullah-roab-sudan"],
  ["/dish/mullah-robe-sudan", "/recipe/mullah-roab-sudan"],
  ["/recipe/baasto-somali", "/recipe/baasto-somalia"],
  ["/dish/baasto-somali", "/recipe/baasto-somalia"],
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
  ["/dish/abacha-with-ugba-ng", "/recipe/abacha-ugba-ng"],
  ["/story/abacha-with-ugba-ng", "/recipe/abacha-ugba-ng"],
  ["/recipe/abacha-with-ugba-ng", "/recipe/abacha-ugba-ng"],
  ["/dish/abacha-african-salad-ng", "/recipe/abacha-african-salad-nigeria"],
  ["/story/abacha-african-salad-ng", "/recipe/abacha-african-salad-nigeria"],
  ["/recipe/abacha-african-salad-ng", "/recipe/abacha-african-salad-nigeria"],
  ["/dish/achara-pickled-vegetables-ng", "/recipe/achara-ng"],
  ["/story/achara-pickled-vegetables-ng", "/recipe/achara-ng"],
  ["/recipe/achara-pickled-vegetables-ng", "/recipe/achara-ng"],
  ["/dish/banga-soup-niger-delta-ng", "/recipe/banga-soup-ng"],
  ["/story/banga-soup-niger-delta-ng", "/recipe/banga-soup-ng"],
  ["/recipe/banga-soup-niger-delta-ng", "/recipe/banga-soup-ng"],
  ["/dish/ofe-oha-oha-leaf-soup-nigeria", "/recipe/ofe-oha-leaf-soup-nigeria"],
  ["/story/ofe-oha-oha-leaf-soup-nigeria", "/recipe/ofe-oha-leaf-soup-nigeria"],
  ["/recipe/ofe-oha-oha-leaf-soup-nigeria", "/recipe/ofe-oha-leaf-soup-nigeria"],
  ["/dish/kilishi-spiced-jerky-nigeria", "/recipe/kilishi-spiced-jerky"],
  ["/story/kilishi-spiced-jerky-nigeria", "/recipe/kilishi-spiced-jerky"],
  ["/recipe/kilishi-spiced-jerky-nigeria", "/recipe/kilishi-spiced-jerky"],
  ["/dish/tuwo-shinkafa-with-miyan-taushe-nigeria-north", "/recipe/tuwo-shinkafa-miyan-taushe-nigeria"],
  ["/story/tuwo-shinkafa-with-miyan-taushe-nigeria-north", "/recipe/tuwo-shinkafa-miyan-taushe-nigeria"],
  ["/recipe/tuwo-shinkafa-with-miyan-taushe-nigeria-north", "/recipe/tuwo-shinkafa-miyan-taushe-nigeria"],
  ["/dish/ofada-rice-with-ayamase-sauce-ng", "/recipe/ofada-rice-ng"],
  ["/story/ofada-rice-with-ayamase-sauce-ng", "/recipe/ofada-rice-ng"],
  ["/recipe/ofada-rice-with-ayamase-sauce-ng", "/recipe/ofada-rice-ng"],
  ["/dish/moin-moin-steamed-bean-pudding-ng", "/recipe/moin-moin-nigeria"],
  ["/story/moin-moin-steamed-bean-pudding-ng", "/recipe/moin-moin-nigeria"],
  ["/recipe/moin-moin-steamed-bean-pudding-ng", "/recipe/moin-moin-nigeria"],
  ["/dish/nigerian-peanut-soup-soup", "/recipe/groundnut-soup-nigeria"],
  ["/story/nigerian-peanut-soup-soup", "/recipe/groundnut-soup-nigeria"],
  ["/recipe/nigerian-peanut-soup-soup", "/recipe/groundnut-soup-nigeria"],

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
