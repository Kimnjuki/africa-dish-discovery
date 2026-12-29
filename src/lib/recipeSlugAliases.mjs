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
  // Unique cookbook imports collapse onto the same-dish public slug.
  ["mashed-dukkah-cauliflower-egypt-mina", "mashed-dukkah-cauliflower"],
  ["beef-tenderloin-kebabs-with-egyptian-pepper-sauce-egypt-mina", "beef-tenderloin-kebabs-with-egyptian-pepper-sauce"],
  ["carob-ice-cream-egypt-mina", "carob-ice-cream"],
  ["lemon-saffron-couscous-egypt-mina", "lemon-saffron-couscous"],
  ["spiced-tomato-braised-lamb-shanks-egypt-mina", "spiced-tomato-braised-lamb-shanks"],
  ["braised-oxtails-with-potatoes-and-shaved-carrots-egypt-mina", "braised-oxtails-with-potatoes-and-shaved-carrots"],
  ["date-chutney-egypt-mina", "date-chutney"],
  ["harissa-ratatouille-egypt-mina", "harissa-ratatouille"],
  ["samak-singari-egypt-mina", "samak-singari"],
  ["zaatar-cured-salmon-with-tzatziki-and-salmon-roe-egypt-mina", "zaatar-cured-salmon"],
  ["alexandria-fish-fry-egypt-mina", "alexandria-fish-fry"],
  ["alexandria-steak-sandwiches-egypt-mina", "alexandria-steak-sandwiches"],
  ["baharat-chicken-in-grape-leaves-with-tangerine-labne-egypt-mina", "baharat-chicken-in-grape-leaves-with-tangerine-labne"],
  ["baharat-egypt-mina", "baharat"],
  ["baklava-napoleon-egypt-mina", "baklava-napoleon"],
  ["black-harissa-lamb-chops-with-fava-beans-peas-mint-and-dried-lime-yogurt-egypt-mina", "black-harissa-lamb-chops-with-fava-beans-peas-mint-and-dried-lime-yogurt"],
  ["blistered-cherry-tomatoes-egypt-mina", "blistered-cherry-tomatoes"],
  ["cardamom-candied-pistachios-egypt-mina", "cardamom-candied-pistachios"],
  ["chicken-stock-egypt-mina", "chicken-stock"],
  ["chile-oil-egypt-mina", "chile-oil"],
  ["crispy-onions-egypt-mina", "crispy-onions"],
  ["cucumber-honeydew-juice-egypt-mina", "cucumber-honeydew-juice"],
  ["dukkah-spice-egypt-mina", "dukkah-spice"],
  ["feta-brined-spatchcock-chicken-with-mint-and-green-onions-egypt-mina", "feta-brined-spatchcock-chicken-with-mint-and-green-onions"],
  ["grilled-lamb-kofta-with-chile-labne-egypt-mina", "grilled-lamb-kofta-with-chile-labne"],
  ["grilled-sesame-quail-with-black-tahina-egypt-mina", "grilled-sesame-quail-with-black-tahina"],
  ["grilled-swordfish-with-nigella-seeds-preserved-lemon-and-green-onions-egypt-mina", "grilled-swordfish-with-nigella-seeds-preserved-lemon-and-green-onions"],
  ["hibiscus-pomegranate-juice-egypt-mina", "hibiscus-pomegranate-juice"],
  ["how-to-make-dill-yogurt-espuma-egypt-mina", "how-to-make-dill-yogurt-espuma"],
  ["hummus-egypt-mina", "hummus-egypt"],
  ["hummus-with-cauliflower-pomegranate-and-foie-gras-egypt-mina", "hummus-with-cauliflower-pomegranate-and-foie-gras"],
  ["kataifi-wrapped-caramelized-bananas-egypt-mina", "kataifi-wrapped-caramelized-bananas"],
  ["labne-egypt-mina", "labne"],
  ["labne-frozen-yogurt-with-stone-fruit-egypt-mina", "labne-frozen-yogurt-with-stone-fruit"],
  ["lamb-meatballs-with-ricotta-dumplings-and-date-chutney-egypt-mina", "lamb-meatballs-with-ricotta-dumplings-and-date-chutney"],
  ["lemon-potatoes-egypt-mina", "lemon-potatoes"],
  ["lime-popsicles-with-mint-and-white-peach-egypt-mina", "lime-popsicles-with-mint-and-white-peach"],
  ["limeade-egypt-mina", "limeade"],
  ["maamoul-egypt-mina", "maamoul"],
  ["macaroni-bechamel-with-mushroom-bolognese-egypt-mina", "macaroni-bechamel-with-mushroom-bolognese"],
  ["mango-basbousa-egypt-mina", "mango-basbousa"],
  ["mango-ketchup-egypt-mina", "mango-ketchup"],
  ["middle-eastern-vegetable-stock-egypt-mina", "middle-eastern-vegetable-stock"],
  ["minervas-fayesh-egypt-mina", "minervas-fayesh"],
  ["mushroom-stock-egypt-mina", "mushroom-stock"],
  ["okra-with-shallots-and-chile-egypt-mina", "okra-with-shallots-and-chile"],
  ["one-pot-toasted-orzo-with-duck-ragu-egypt-mina", "one-pot-toasted-orzo-with-duck-ragu"],
  ["phyllo-crusted-sole-with-dukkah-beurre-blanc-and-golden-raisins-egypt-mina", "phyllo-crusted-sole-with-dukkah-beurre-blanc-and-golden-raisins"],
  ["raspberry-rose-water-granita-egypt-mina", "raspberry-rose-water-granita"],
  ["rice-pudding-with-figs-egypt-mina", "rice-pudding-with-figs"],
  ["roasted-squab-with-farro-and-rice-egypt-mina", "roasted-squab-with-farro-and-rice"],
  ["roasted-squash-steak-with-brussels-sprouts-and-onion-labne-egypt-mina", "roasted-squash-steak-with-brussels-sprouts-and-onion-labne"],
  ["roasted-tomatoes-with-smoked-dukkah-egypt-mina", "roasted-tomatoes-with-smoked-dukkah"],
  ["roasted-white-sweet-potatoes-with-mixed-herbs-egypt-mina", "roasted-white-sweet-potatoes-with-mixed-herbs"],
  ["saffron-fingerling-potatoes-egypt-mina", "saffron-fingerling-potatoes"],
  ["salt-baked-whole-fish-with-zucchini-and-lemon-egypt-mina", "salt-baked-whole-fish-with-zucchini-and-lemon"],
  ["simple-syrup-egypt-mina", "simple-syrup"],
  ["sizzling-prawns-egypt-mina", "sizzling-prawns"],
  ["smoked-dukkah-egypt-mina", "smoked-dukkah"],
  ["tangerine-carrot-juice-with-aleppo-sugar-egypt-mina", "tangerine-carrot-juice-with-aleppo-sugar"],
  ["tomato-braised-fennel-egypt-mina", "tomato-braised-fennel"],
  ["tomato-ginger-glazed-salmon-egypt-mina", "tomato-ginger-glazed-salmon"],
  ["vanilla-roasted-figs-egypt-mina", "vanilla-roasted-figs"],
  ["zucchini-mahshi-egypt-mina", "zucchini-mahshi"],
];

/**
 * Extra near-duplicates that split impressions (GSC).
 * Keep injera → one URL: /recipe/injera owns enrichment + top query demand.
 * @type {Array<[string, string]>}
 */
/** Accented import slugs → ASCII canonical URLs (T-A2). DB still stores the accented slug. */
export const NON_ASCII_ALIAS_PAIRS = [
  [
    "achard-de-légumes-madagascar",
    "achard-de-legumes-madagascar"
  ],
  [
    "achard-légumes-mauricien-mauritius",
    "achard-legumes-mauricien-mauritius"
  ],
  [
    "aloko-béninois-benin",
    "aloko-beninois-benin"
  ],
  [
    "amêijoas-à-moçambicana-mozambique",
    "ameijoas-a-mocambicana-mozambique"
  ],
  [
    "angú-de-banana-sao-tome-and-principe",
    "angu-de-banana-sao-tome-and-principe"
  ],
  [
    "arroz-com-feijão-de-oleo-de-palma-angola",
    "arroz-com-feijao-de-oleo-de-palma-angola"
  ],
  [
    "bangui-grillé-central-african-republic",
    "bangui-grille-central-african-republic"
  ],
  [
    "bilá-equatorial-guinea",
    "bila-equatorial-guinea"
  ],
  [
    "bissap-burkinabé-burkina-faso",
    "bissap-burkinabe-burkina-faso"
  ],
  [
    "blablá-sao-tome-and-principe",
    "blabla-sao-tome-and-principe"
  ],
  [
    "bôbô-de-camarão-sao-tome-and-principe",
    "bobo-de-camarao-sao-tome-and-principe"
  ],
  [
    "bol-renversé-mauritius",
    "bol-renverse-mauritius"
  ],
  [
    "bolinhos-de-feijão-guinea-bissau",
    "bolinhos-de-feijao-guinea-bissau"
  ],
  [
    "bouillie-de-mais-guinée-guinea",
    "bouillie-de-mais-guinee-guinea"
  ],
  [
    "bouillon-brèdes-mauritius",
    "bouillon-bredes-mauritius"
  ],
  [
    "boulettes-de-poisson-séché-chad",
    "boulettes-de-poisson-seche-chad"
  ],
  [
    "bourgeois-grillé-seychelles",
    "bourgeois-grille-seychelles"
  ],
  [
    "camarão-com-alho-mozambique",
    "camarao-com-alho-mozambique"
  ],
  [
    "chabéu-guinea-bissau",
    "chabeu-guinea-bissau"
  ],
  [
    "deutsch-südwest-kaffee-namibia",
    "deutsch-sudwest-kaffee-namibia"
  ],
  [
    "djenkoumé-togo-togo",
    "djenkoume-togo-togo"
  ],
  [
    "feijão-com-oleo-de-palma-angola",
    "feijao-com-oleo-de-palma-angola"
  ],
  [
    "feijoada-de-bijagós-guinea-bissau",
    "feijoada-de-bijagos-guinea-bissau"
  ],
  [
    "frango-à-cabidela-santomense-sao-tome-and-principe",
    "frango-a-cabidela-santomense-sao-tome-and-principe"
  ],
  [
    "fritter-de-néré-benin",
    "fritter-de-nere-benin"
  ],
  [
    "fruta-pão-assada-sao-tome-and-principe",
    "fruta-pao-assada-sao-tome-and-principe"
  ],
  [
    "grüner-spargel-namibia",
    "gruner-spargel-namibia"
  ],
  [
    "kokonté-togo",
    "kokonte-togo"
  ],
  [
    "kuli-kuli-béninois-benin",
    "kuli-kuli-beninois-benin"
  ],
  [
    "lüderitz-oysters-namibia",
    "luderitz-oysters-namibia"
  ],
  [
    "pãozinho-mozambique",
    "paozinho-mozambique"
  ],
  [
    "poisson-à-la-sauce-coco-comoros",
    "poisson-a-la-sauce-coco-comoros"
  ],
  [
    "poisson-braisé-conakry-guinea",
    "poisson-braise-conakry-guinea"
  ],
  [
    "poisson-salé-aux-bananes-gabon",
    "poisson-sale-aux-bananes-gabon"
  ],
  [
    "poulet-à-la-moambé-centrafricain-central-african-republic",
    "poulet-a-la-moambe-centrafricain-central-african-republic"
  ],
  [
    "poulet-à-la-nyembwe-congo-republic-of-the-congo",
    "poulet-a-la-nyembwe-congo-republic-of-the-congo"
  ],
  [
    "poulet-à-la-vanille-comorien-comoros",
    "poulet-a-la-vanille-comorien-comoros"
  ],
  [
    "poulet-à-larachide-tchadien-chad",
    "poulet-a-larachide-tchadien-chad"
  ],
  [
    "poulet-kedjenou-guinée-guinea",
    "poulet-kedjenou-guinee-guinea"
  ],
  [
    "prego-no-pão-mozambique",
    "prego-no-pao-mozambique"
  ],
  [
    "puré-de-plátano-verde-equatorial-guinea",
    "pure-de-platano-verde-equatorial-guinea"
  ],
  [
    "sauce-feuille-guinée-guinea",
    "sauce-feuille-guinee-guinea"
  ],
  [
    "sigá-guinea-bissau",
    "siga-guinea-bissau"
  ],
  [
    "thieré-mauritanien-mauritania",
    "thiere-mauritanien-mauritania"
  ],
  [
    "tilapia-à-la-vanille-madagascar",
    "tilapia-a-la-vanille-madagascar"
  ],
  [
    "yassa-béninois-benin",
    "yassa-beninois-benin"
  ]
];

export const EXTRA_RECIPE_ALIAS_PAIRS = [
  // Listed under the wrong country, or named after the wrong dish.
  ["kanya-chad", "kanya-sierra-leone"],
  ["kittelly-liberia", "kittley-torborgee-liberia"],
  ["torbojee-liberia", "torborgee-liberia"],
  ["benachin-fish-senegal", "benachin-meat-senegal"],
  ["matapa-guinea-bissau", "matapa-mozambique"],
  ["kafteji-alexandrian-style", "kafteji-tunisia"],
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
  // GSC "Crawled – not indexed" African recipe losers still returning 404.
  ["miyan-kuka-baobab-leaf-soup-nigeria-north", "miyan-kuka-baobab-soup-nigeria"],
  ["puff-puff-nigeria", "puff-puff"],
  ["puff-puff-african-doughnuts", "puff-puff"],
  ["yam-pottage-asaro-nigeria", "yam-porridge-asaro-nigeria"],
  ["ofada-stew-nigeria", "ofada-stew-ayamase-green"],
  ["fufu-and-egusi-soup-nigeria", "fufu-and-egusi-soup"],
  ["abacha-with-ugba-ng", "abacha-ugba-ng"],
  ["abacha-african-salad-ng", "abacha-african-salad-nigeria"],
  ["achara-pickled-vegetables-ng", "achara-ng"],
  ["banga-soup-niger-delta-ng", "banga-soup-ng"],
  ["ofe-oha-oha-leaf-soup-nigeria", "ofe-oha-leaf-soup-nigeria"],
  ["kilishi-spiced-jerky-nigeria", "kilishi-spiced-jerky"],
  ["tuwo-shinkafa-with-miyan-taushe-nigeria-north", "tuwo-shinkafa-miyan-taushe-nigeria"],
  ["ofada-rice-with-ayamase-sauce-ng", "ofada-rice-ng"],
  ["moin-moin-steamed-bean-pudding-ng", "moin-moin-nigeria"],
  // Cookbook "Nigerian Peanut Soup" import → real African groundnut soup
  ["nigerian-peanut-soup-soup", "groundnut-soup-nigeria"],
  // Bing Webmaster: mangled accent slug + query variants → ASCII winners
  ["ad-m-soup-togo", "ademe-soup-togo"],
  ["ademe-togo", "ademe-soup-togo"],
  ["ademe-dessi-togo", "ademe-soup-togo"],
  ["sauce-ademe-togo", "ademe-soup-togo"],
  ["poulet-byciclette-burkina-faso", "poulet-bicyclette-burkina-faso"],
  ["poulet-byciclette-burkina", "poulet-bicyclette-burkina-faso"],
  ["chakcouta-algeria", "chakchouka-algeria"],
  ["chakcouta", "chakchouka-algeria"],
  ["ranon-ampango-madagascar", "ranonpango-madagascar"],
  ["ranonampango-madagascar", "ranonpango-madagascar"],
  ["ranon-apango-madagascar", "ranonpango-madagascar"],
  ["mullah-robe-sudan", "mullah-roab-sudan"],
  ["mullah-robe", "mullah-roab-sudan"],
  ["baasto-somali-food", "baasto-somalia"],
  ["baasto-somali", "baasto-somalia"],
  // GSC Dec 2026 near-duplicates splitting impressions
  ["fakoye-malien-mali", "fakoye-mali"],
  ["fufu-ghana-ghana", "fufu-ghana"],
  ["kwanga-congo", "kwanga-drc"],
  ["kwanga-dr-congo", "kwanga-drc"],
  ["chikwanga-drc", "kwanga-drc"],
  ["brukutu-nigeria", "burukutu-nigeria"],
  // bissap-juice-senegal already in WAVE2_RECIPE_ALIAS_PAIRS — do not duplicate
  // SiteOne Dec 12: duplicate titles / near-dupes → single winners
  ["abacha-ng", "abacha-african-salad-nigeria"],
  ["abacha-nigeria", "abacha-african-salad-nigeria"],
  ["chikanda-zambia-african-polony", "chikanda-zambia"],
  ["injera-with-doro-wat", "injera-doro-wat"],
  ["kitfo-gurage-ethiopian", "kitfo-ethiopia"],
  ["palava-sauce-liberia-ghana", "palava-sauce-liberia"],
  ["poulet-au-nyembwe-gabon-gabon", "nyembwe-chicken-gabon"],
  // GSC Duplicate canonical Dec 17 — African near-dupes
  ["bunny-chow-durban-original", "bunny-chow"],
  ["bunny-chow-durban-curry-bread", "bunny-chow"],
  ["bunny-chow-durban-south-africa", "bunny-chow"],
  ["bunny-chow-south-africa", "bunny-chow"],
  // GSC Soft 404 Dec 17 — collapse weaker near-dupes onto stronger winners
  ["piri-piri-chicken-maputo", "piri-piri-chicken-mozambique"],
  ["piri-piri-chicken-maputo-mozambique", "piri-piri-chicken-mozambique"],
  ["ugandan-rolex", "rolex-uganda"],
  ["ugandan-rolex-uganda", "rolex-uganda"],
  ["doro-wat-et", "doro-wat-ethiopia"],
  ["egusi-soup-ng", "egusi-soup-nigeria"],
  ["obe-ata-nigerian-red-stew-nigeria", "obe-ata-nigeria"],
  ["chipsi-mayai-tanzania", "chipsi-mayai-tanzanian-omelette"],
  ["urojo-zanzibar-mix-tanzania-zanzibar", "urojo-tanzania"],
  ["urojo-zanzibar-mix-tanzania", "urojo-tanzania"],
  ["pweza-wa-nazi-octopus-in-coconut-zanzibar", "pweza-wa-nazi-octopus-zanzibar"],
  ["pweza-wa-nazi-tanzania", "pweza-wa-nazi-octopus-zanzibar"],
  ["injera-ethiopia", "injera"],
  ["shiro-et", "shiro-wat-ethiopia"],
  ["fufu-gh", "fufu-ghana"],
  ["ugali-ke", "ugali-na-samaki"],
  ["mandazi", "mandazi-ke"],
  ["harira", "harira-soup"],
  ["egyptian-koshari", "koshari"],
  ["chakalaka", "chakalaka-south-africa"],
  ["shiro", "shiro-wat-ethiopia"],
  ["misir-wot", "misir-wat-ethiopia"],
  ["sukuma-wiki", "sukuma-wiki-kenya"],
  ["sukuma-wiki-kenyan-greens", "sukuma-wiki-kenya"],
  ["sukuma-wiki-kenyan-kenya", "sukuma-wiki-kenya"],
  ["ugali-with-sukuma-wiki", "sukuma-wiki-kenya"],
  ["chin-chin-ng", "chin-chin-nigeria"],
  ["kenkey-fermented-corn-dumpling-gh", "kenkey-ghana"],
  ["ifisashi-zambian-zambia", "ifisashi-zambia"],
  ["rechta-alg-rienne-algeria", "rechta-algeria"],
  ["poulet-nyembwe-gabon", "nyembwe-chicken-gabon"],
  ["yam-pottage-nigeria", "yam-porridge-asaro-nigeria"],
  ["ofada-rice-stew-nigeria", "ofada-stew-ayamase-green"],
  ["okra-soup-ng", "okra-soup-nigeria"],
  ["ogbono-soup-ng", "ogbono-soup-nigeria"],
  ["beghrir", "baghrir"],
  ["egyptian-basbousa", "basbousa"],
  ["koshari-lentil-sauce-egypt", "koshari"],
  // Keep Mauritanian thieboudienne on its own URL — it is not the Senegalese canonical.
  ["bobotie-south-africa", "bobotie"],
  ["suya-nigeria", "suya"],
  ["jollof-rice", "jollof-rice-nigeria"],
  ["jollof-rice-ng", "jollof-rice-nigeria"],
  ["nyama-choma-kenya", "nyama-choma"],
  ["ful-medames-egypt", "ful-medames"],
  ["babenda-burkina", "babenda-burkina-faso"],
  ["alloco-c-te-d-ivoire", "alloco"],
  ["sambusa-somalia", "sambusa"],
  ["pilau-tanzania", "pilau"],
  ["bissara-fava-bean-soup-morocco", "bissara-morocco"],
  ["d-gu-mali", "degue-mali"],
  ["soupou-kandja-senegal", "soupou-kandja"],
  ["kanda-ti-nyma-car", "kanda-ti-nyma-central-african-republic"],
  ["rooibos-za", "rooibos-tea-south-africa"],
  ["masa-northern-nigeria", "masa-nigeria"],
  ["ewa-agoyin", "ewa-agoyin-nigeria"],
  ["superkanja-gambia", "superkanja"],
  ["garba-ivory-coast", "garba-c-te-d-ivoire"],
  ["attieke-grilled-chicken", "attieke-ci"],
  ["bofrot-puff-puff-ghana", "bofrot"],
  ["brik-tunisien-fried-pastry", "brik-tunisia"],
  ["brik-tunisien-tunisia", "brik-tunisia"],
  ["mkate-mayai-tanzania", "mkate-mayai"],
  ["pepper-soup-catfish-nigerian", "pepper-soup-nigeria"],
  ["kenyan-chapati", "chapati"],
  ["sweet-street-chapati-kenya", "chapati"],
  ["akara-beans-fritters-west-africa", "akara-nigeria"],
  ["banku-okro-stew-ghana", "banku-ghana"],
  ["moroccan-spiced-ground-beef-tagine", "tagine"],
  // Same-country near-dupes only. Distinct national dishes keep their own URLs.
  ["mullah-ahmar-sudan", "mullah-roab-sudan"],
  ["djerma-niger", "djerma-peanut-soup-niger"],
  ["poisson-a-l-etouffee-gabon", "poisson-sale-aux-bananes-gabon"],
  ["odika-chicken-gabon", "nyembwe-chicken-gabon"],
  ["to-mali", "to-okra-sauce-mali"],
  ["jollof-arancini-italy-nigeria", "jollof-rice-nigeria"],
  // GSC Excluded-by-noindex Dec 17
  ["nyembwe-gabonais-gabon", "nyembwe-chicken-gabon"],
  ["malewa-smoked-bamboo-shoots-uganda-east", "malewa-smoked-bamboo-uganda"],
  ["ofe-oha-oha-leaf-soup-nigeria", "ofe-oha-leaf-soup-nigeria"],
  ["ginger-beer-liberia", "liberian-ginger-beer"],
  ["lekhotloane-lesotho", "lekhotloane-lesotho-dumplings"],
  // GSC Alternate canonical Dec 17 — one-hop /recipes?recipe= losers
  ["waakye-ghanaian-rice-beans", "waakye-ghana"],
  ["kenkey-gh", "kenkey-ghana"],
  ["riz-gras-burkina", "riz-gras-burkina-faso"],
  ["peanut-butter-soup-soup", "groundnut-soup-nigeria"],
  ["fish-curry-east-africa", "mchuzi-wa-samaki-tanzania"],
  ["bourgeois-grill", "bourgeois-grille-seychelles"],
  ["red-red-ghana", "red-red-ghanaian-bean-stew"],
  ["rooibos-tea-za", "rooibos-tea-south-africa"],
  ["pilaou-comorien-comoros", "pilaou-comorien"],
  ["pepesup-equatorial-guinea", "pepesoup-carne-eq-guinea"],
  ["pepesoup-de-carne-equatorial-guinea", "pepesoup-carne-eq-guinea"],
  ["chadian-kissar-chad", "chadian-kissar"],
  ["algerian-couscous-royale-algeria", "algerian-couscous-royale"],
  ["maharage-ya-nazi-tanzania", "coconut-bean-soup-tanzania"],
  ["groundnut-stew-maafe-ml", "maafe-ml"],
  // Bing AI-cited URLs (Dec 27) that returned 404 → closest live dish
  ["t-burkina-faso", "to-burkina-faso"],
  ["moroccan-roasted-chickpea-and-eggplant-salad", "zaalouk-morocco"],
  // Bing query report Dec 27 — same-dish near-dupes splitting impressions
  ["sambusa-so", "sambusa"],
  ["dorho-tsebhi-eritrea", "tsebhi-derho-eritrea"],
  ["nyembwe-gabonais-palm-chicken", "nyembwe-chicken-gabon"],
  ["ifisashi-zambian-greens-peanut", "ifisashi-zambia"],
  ["emahewu-emaswati-eswatini", "emahewu-eswatini"],
  ["shiro-wot-ethiopia", "shiro-wat-ethiopia"],
  ["sukuma-wiki-ke", "sukuma-wiki-kenya"],
  ["mahshi-kromb", "mahshi-cromb-cairo-egypt"],
  // Placeholder-step recipes (Dec 29) that duplicate a properly written dish
  ["eboo-boo-uganda", "boo-stew-uganda"],
  ["cowpea-leaves-in-groundnut-uganda", "boo-stew-uganda"],
  ["bamboo-sauce-uganda", "malewa-smoked-bamboo-uganda"],
  ["dressed-chicken-luwombo-uganda", "luwombo-uganda"],
  ["steamed-matooke-uganda", "matoke-uganda"],
  ["skoudehkaris-djibouti", "skoudehkaris-djiboutien-spiced"],
  ["cachupa-rica-cape-verde", "cachupa"],
  ["mahjouba", "mhadjeb"],
];

/**
 * Wave 2–3 near-duplicate consolidation (R3-5).
 * Losers stay reachable via 301 (nginx auto-map + client alias redirect).
 * @type {Array<[string, string]>}
 */
export const WAVE2_RECIPE_ALIAS_PAIRS = [
  ["atti-k-c-te-d-ivoire", "attieke-ci"],
  ["bissap-juice", "bissap-senegal"],
  ["bissap-juice-senegal", "bissap-senegal"],
  ["bissap-sn", "bissap-senegal"],
  ["injera-et", "injera"],
  ["kachumbari-ke", "kachumbari"],
  ["mkatra-foutra-comorien-comoros", "mkatra-foutra-comoros"],
];

/** @type {Array<[string, string]>} */
export const RECIPE_ALIAS_PAIRS = [
  ...EGYPT_MINA_ALIAS_PAIRS,
  ...EXTRA_RECIPE_ALIAS_PAIRS,
  ...WAVE2_RECIPE_ALIAS_PAIRS,
  ...NON_ASCII_ALIAS_PAIRS,
];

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

/** Map public/canonical ASCII slug back to the DB-stored (possibly accented) slug. */
const winnerToStorage = new Map(
  NON_ASCII_ALIAS_PAIRS.map(([storage, winner]) => [winner, storage])
);

/**
 * @param {string} slug
 * @returns {string} slug to query in Supabase / caches
 */
export function recipeStorageSlug(slug) {
  const s = String(slug || "").trim();
  if (!s) return s;
  return winnerToStorage.get(s) || s;
}

/** ASCII-fold a slug (NFKD, strip combining marks). */
export function asciiFoldSlug(slug) {
  return String(slug || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function canonicalRecipeSlug(slug) {
  const s = String(slug || "").trim();
  if (!s) return s;
  const mapped = loserToWinner.get(s);
  if (mapped) return mapped;
  const folded = asciiFoldSlug(s);
  if (folded && folded !== s) return loserToWinner.get(folded) || folded;
  return s;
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

/** Nginx map lines: /recipe/loser → /recipe/winner (deduped; last winner wins). */
export function listRecipeAliasRedirectPaths() {
  const byFrom = new Map();
  for (const [loser, winner] of RECIPE_ALIAS_PAIRS) {
    byFrom.set(`/recipe/${loser}`, `/recipe/${winner}`);
  }
  return [...byFrom.entries()];
}
