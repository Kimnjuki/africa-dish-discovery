/**
 * Keyword pillar pages for Ubersuggest/Ahrefs-style cluster SEO.
 * Africa-first topical authority: country hubs, regional guides, diet, staples, diaspora.
 */

import { KEYWORD_SEO_PILLARS } from "./seoKeywordPillars.mjs";

/**
 * @typedef {{ q: string, a: string }} Faq
 * @typedef {{
 *   path: string,
 *   title: string,
 *   description: string,
 *   h1: string,
 *   keywords: string,
 *   intro: string,
 *   directAnswer: string,
 *   sections: { heading: string, paragraphs: string[] }[],
 *   faqs: Faq[],
 *   featuredSlugs?: string[],
 *   countrySlug?: string,
 *   countrySlugs?: string[],
 *   categoryNeedles?: string[],
 *   continent?: string,
 *   dietTag?: string,
 *   relatedPillars?: { href: string, label: string }[],
 *   relatedCountries?: { href: string, label: string }[],
 * }} SeoPillar
 */

/** @type {SeoPillar[]} */
export const SEO_PILLARS = [
  {
    path: "/kenyan-recipes",
    title: "Kenyan Food & Recipes: Ugali, Pilau, Nyama Choma",
    description:
      "Kenyan food guide with authentic recipes — ugali, nyama choma, chapati, sukuma wiki, and mahamri with steps, tips, and diaspora-friendly swaps.",
    h1: "Kenyan Food & Recipes: Ugali, Street Snacks & Dinner Ideas",
    keywords:
      "Kenyan recipes, traditional Kenyan food, easy Kenyan recipes, Kenyan dinner ideas, Kenyan street food, ugali recipe Kenya, nyama choma, mahamri, sukuma wiki",
    intro:
      "Kenyan cooking centers on maize, greens, grilled meat, coconut coasts, and East African breads. This hub collects traditional Kenyan recipes for weeknights, street-food cravings, and festive tables.",
    directAnswer:
      "Kenyan recipes typically pair a starch such as ugali or chapati with sukuma wiki, stews, or grilled nyama choma. Start with ugali, then add greens, beans, or meat depending on your pantry.",
    sections: [
      {
        heading: "Staples every Kenyan cook knows",
        paragraphs: [
          "Ugali is the daily swallow made from maize flour. Chapati and mandazi cover soft breads and fried dough. Sukuma wiki (collard greens) is the everyday vegetable side, while githeri combines maize and beans for a filling one-pot meal.",
          "Coastal Kenya leans into coconut, seafood, and Swahili spices. Inland and highland cooking highlights beef, goat, chicken, and hearty stews. Browse the full Kenya food guide for pantry notes and meal structure.",
        ],
      },
      {
        heading: "Easy Kenyan dinner ideas",
        paragraphs: [
          "For beginners abroad: ugali with sukuma wiki, beef stew with chapati, or coconut bean stew. Street-food fans can start with mahamri or grilled meat marinades before attempting longer weekend cooks.",
          "Each recipe on LadhaQuest includes local names, substitutions for hard-to-find ingredients, and links to related East African dishes so you can build a full Kenyan menu.",
        ],
      },
    ],
    faqs: [
      {
        q: "What are the most popular Kenyan recipes for beginners?",
        a: "Start with ugali, sukuma wiki, Kenyan chapati, and a simple beef or bean stew. These use accessible ingredients and teach core Kenyan textures and seasoning.",
      },
      {
        q: "What is traditionally served with ugali?",
        a: "Ugali is usually served with sukuma wiki, meat stew, fish, or beans. It is meant to scoop sauces rather than be eaten alone.",
      },
      {
        q: "Can I cook Kenyan food without specialty stores?",
        a: "Yes. Many dishes work with maize flour, collard greens, beans, tomatoes, onions, and common spices. LadhaQuest recipes list diaspora-friendly substitutions where needed.",
      },
    ],
    featuredSlugs: [
      "beef-stew-ugali-kenya",
      "ugali-na-samaki",
      "sukuma-wiki-kenya",
      "chapati",
      "mahamri-kenya",
      "nyama-choma",
    ],
    countrySlug: "kenya",
    relatedPillars: [
      { href: "/african-staple-foods", label: "African staple foods" },
      { href: "/african-diaspora-recipes", label: "Diaspora cooking guides" },
      { href: "/vegetarian-african-recipes", label: "Vegetarian African recipes" },
    ],
    relatedCountries: [
      { href: "/country/kenya", label: "Kenya food guide" },
      { href: "/country/tanzania", label: "Tanzania" },
      { href: "/country/uganda", label: "Uganda" },
    ],
  },
  {
    path: "/nigerian-recipes",
    title: "Nigerian Food & Recipes: Jollof, Egusi, Suya",
    description:
      "Nigerian food guide with authentic recipes: jollof rice, egusi soup, pepper soup, suya, and party classics — local names and diaspora substitutions.",
    h1: "Nigerian Food & Recipes: Jollof, Egusi, Pepper Soup & More",
    keywords:
      "Nigerian recipes, Nigerian food, easy Nigerian jollof rice recipe, egusi soup, Nigerian pepper soup, suya",
    intro:
      "Nigerian food is bold, pepper-forward, and built for sharing. This hub gathers West Africa’s most searched Nigerian recipes for home cooks and diaspora kitchens.",
    directAnswer:
      "Core Nigerian recipes include jollof rice, egusi soup with swallow, pepper soup, suya, and fried plantain. Start with jollof or egusi if you want the flavors people search for most.",
    sections: [
      {
        heading: "Party food and everyday pots",
        paragraphs: [
          "Jollof rice anchors celebrations. Egusi, egusi soup, and other seed-thickened soups pair with eba, pounded yam, or wheat swallow. Pepper soup is the light, aromatic broth for cold nights or recovery meals.",
          "Street classics like suya bring smoky spice. Many recipes scale well for meal prep — cook a base stew once and rotate swallows or rice through the week.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the easiest Nigerian recipe for beginners?",
        a: "Jollof rice and pepper soup are approachable once you have a blender for peppers and tomatoes. Egusi is next if you can find melon seeds or a close substitute.",
      },
      {
        q: "Where can I find Nigerian ingredients abroad?",
        a: "African grocery stores stock egusi, iru, palm oil, and suya spice. LadhaQuest lists substitutions such as pumpkin seeds for egusi and chili blends for suya when specialty shops are far away.",
      },
    ],
    featuredSlugs: [
      "jollof-rice-nigeria",
      "egusi-soup-nigeria",
      "suya",
      "pepper-soup-nigeria",
    ],
    countrySlug: "nigeria",
    relatedPillars: [
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/african-ingredients", label: "African ingredients guide" },
    ],
    relatedCountries: [
      { href: "/country/nigeria", label: "Nigeria food guide" },
      { href: "/country/ghana", label: "Ghana" },
      { href: "/country/senegal", label: "Senegal" },
    ],
  },
  {
    path: "/ghanaian-recipes",
    title: "Ghanaian Food & Recipes: Waakye, Banku, Stews",
    description:
      "Ghanaian food guide with authentic recipes: waakye, banku and tilapia, groundnut soup, and jollof — steps and ingredient swaps for home cooks.",
    h1: "Ghanaian Food & Recipes: Waakye, Banku, Groundnut Soup & More",
    keywords:
      "Ghanaian recipes, Ghanaian food, Ghanaian waakye recipe, banku and tilapia, Ghanaian groundnut soup",
    intro:
      "Ghanaian cooking balances fermented flavors, peanut soups, grilled fish, and rice-and-bean plates. Use this hub for classic Ghanaian recipes and weeknight adaptations.",
    directAnswer:
      "Popular Ghanaian recipes include waakye, banku with tilapia, groundnut soup, red red, and Ghanaian jollof. Fermented corn dough and peanut bases define many home and street meals.",
    sections: [
      {
        heading: "What to cook first from Ghana",
        paragraphs: [
          "Banku and tilapia teaches fermented corn dough and grilled fish. Waakye is the rice-and-beans plate with shito and sides. Groundnut soup is a weeknight-friendly peanut stew that works with chicken or vegetarian proteins.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is waakye?",
        a: "Waakye is a Ghanaian rice and beans dish cooked with sorghum leaves for color, typically served with shito, eggs, pasta, and protein.",
      },
    ],
    featuredSlugs: ["banku-and-tilapia-ghana", "waakye-ghana", "groundnut-soup-ghana"],
    countrySlug: "ghana",
    relatedPillars: [
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
    ],
    relatedCountries: [{ href: "/country/ghana", label: "Ghana food guide" }],
  },
  {
    path: "/ethiopian-recipes",
    title: "Ethiopian Food & Recipes: Injera, Doro Wat",
    description:
      "Ethiopian food guide with authentic recipes: injera, doro wat, shiro, and vegetarian fasting platters with berbere guidance and substitutions.",
    h1: "Ethiopian Food & Recipes: Injera, Doro Wat & Vegetarian Wot",
    keywords:
      "Ethiopian recipes, injera recipe Ethiopian, doro wat, vegan Ethiopian recipes, berbere",
    intro:
      "Ethiopian cuisine is built on injera, berbere-spiced stews, and one of the world’s richest Orthodox fasting repertoires. This hub covers iconic Ethiopian recipes for beginners and experienced cooks.",
    directAnswer:
      "Start Ethiopian cooking with injera (or a practical flatbread swap) plus a berbere stew such as doro wat or lentil misir wot. Vegetarian fasting dishes make excellent vegan African dinners.",
    sections: [
      {
        heading: "Injera, berbere, and shared platters",
        paragraphs: [
          "Injera is both bread and utensil. Wot stews — chicken, lentils, chickpeas, greens — are spooned onto the injera for communal eating. Fasting days produced deep vegan technique without meat or dairy.",
          "If teff is scarce, recipes note workable alternatives while keeping sour notes and stew textures recognizable.",
        ],
      },
    ],
    faqs: [
      {
        q: "What can I substitute for berbere spice?",
        a: "Blend paprika, cayenne, garlic powder, ginger, fenugreek, and warm spices. It will not be identical, but it carries heat and aroma for home cooking abroad.",
      },
      {
        q: "Are Ethiopian recipes often vegetarian?",
        a: "Yes. Orthodox fasting traditions created many lentil, split pea, cabbage, and greens dishes that are naturally vegan when cooked with oil instead of niter kibbeh.",
      },
    ],
    featuredSlugs: ["doro-wat-ethiopia", "injera", "shiro-wat-ethiopia", "misir-wat-ethiopia"],
    countrySlug: "ethiopia",
    relatedPillars: [
      { href: "/vegetarian-african-recipes", label: "Vegetarian African recipes" },
      { href: "/african-ingredients", label: "African ingredients & spices" },
    ],
    relatedCountries: [{ href: "/country/ethiopia", label: "Ethiopia food guide" }],
  },
  {
    path: "/south-african-recipes",
    title: "South African Food & Recipes: Braai, Bobotie",
    description:
      "South African food guide: braai sides, bobotie, bunny chow and Cape Malay curries, with home-cook friendly methods.",
    h1: "South African Food & Recipes: Braai Classics, Bobotie & Bunny Chow",
    keywords:
      "South African recipes, bobotie, bunny chow, Cape Malay, braai recipes",
    intro:
      "South African food spans braai culture, Cape Malay spice, township favorites, and Indian-influenced curries. This hub gathers approachable South African recipes for global kitchens.",
    directAnswer:
      "Signature South African recipes include bobotie, bunny chow, chakalaka, pap, and braai marinades. Cape Malay dishes bring fragrant curry spices to weeknight cooking.",
    sections: [
      {
        heading: "From braai to Cape kitchens",
        paragraphs: [
          "Bobotie is a spiced mince bake with egg topping. Bunny chow is a hollowed loaf filled with curry. Chakalaka and pap round out braai plates. Explore the country guide for festive and everyday meal patterns.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is bobotie?",
        a: "Bobotie is a Cape Malay–influenced baked dish of spiced minced meat topped with an egg custard, often served with yellow rice and chutney.",
      },
    ],
    featuredSlugs: ["bobotie", "bunny-chow", "chakalaka-south-africa"],
    countrySlug: "south-africa",
    relatedPillars: [
      { href: "/african-staple-foods", label: "African staple foods" },
      { href: "/african-diaspora-recipes", label: "Diaspora cooking" },
    ],
    relatedCountries: [{ href: "/country/south-africa", label: "South Africa food guide" }],
  },
  {
    path: "/egyptian-recipes",
    title: "Egyptian Food & Recipes: Koshari, Ful, Molokhia",
    description:
      "Egyptian food guide with authentic recipes — koshari, ful medames, hawawshi, and molokhia — with steps, tips, and diaspora-friendly pantry swaps.",
    h1: "Egyptian Food & Recipes: Koshari, Ful Medames & Street Classics",
    keywords:
      "Egyptian recipes, Egyptian food, koshari recipe, ful medames, hawawshi, molokhia, traditional Egyptian dishes",
    intro:
      "Egyptian cooking is grain-first and ancient: overnight ful, layered koshari, green molokhia, and baladi bread as utensil. This hub gathers approachable Egyptian recipes for home cooks abroad.",
    directAnswer:
      "Start Egyptian cooking with ful medames or koshari, then add hawawshi for a street-food night. Bread and a hot tomato-garlic sauce finish most plates.",
    sections: [
      {
        heading: "Staples of the Egyptian table",
        paragraphs: [
          "Ful medames and taameya anchor breakfast. Koshari layers rice, lentils, and pasta under spicy tomato sauce. Molokhia is cooked to a green velvet and served with chicken or rabbit and rice.",
          "Street classics like hawawshi (spiced mince in baladi bread) travel well to diaspora kitchens with pita and common spices.",
        ],
      },
      {
        heading: "Easy Egyptian dinners abroad",
        paragraphs: [
          "Stock dried fava beans, brown lentils, short pasta, rice, cumin, and garlic. Pita stands in for baladi bread. Each LadhaQuest recipe lists substitutions when specialty greens or spices are scarce.",
        ],
      },
    ],
    faqs: [
      {
        q: "What Egyptian dish should beginners cook first?",
        a: "Cook ful medames or koshari first. Both use pantry staples and teach Egyptian seasoning without specialty equipment.",
      },
      {
        q: "What is koshari?",
        a: "Koshari is Egypt’s national comfort bowl: rice, lentils, and pasta topped with chickpeas, fried onions, and a spicy tomato-garlic sauce.",
      },
    ],
    featuredSlugs: ["koshari", "ful-medames", "classic-beef-hawawshi"],
    countrySlug: "egypt",
    relatedPillars: [
      { href: "/african-staple-foods", label: "African staple foods" },
      { href: "/african-diaspora-recipes", label: "Diaspora cooking" },
      { href: "/vegetarian-african-recipes", label: "Vegetarian African recipes" },
    ],
    relatedCountries: [
      { href: "/country/egypt", label: "Egypt food guide" },
      { href: "/country/morocco", label: "Morocco" },
      { href: "/moroccan-recipes", label: "Moroccan recipes" },
    ],
  },
  {
    path: "/senegalese-recipes",
    title: "Senegalese Food & Recipes: Thieboudienne, Yassa, Mafé",
    description:
      "Senegalese food guide with authentic recipes — thieboudienne, chicken yassa, and peanut mafé — plus broken-rice technique and diaspora pantry tips.",
    h1: "Senegalese Food & Recipes: Thieboudienne, Yassa & Peanut Stews",
    keywords:
      "Senegalese recipes, thieboudienne, chicken yassa, mafé, Senegalese food, West African rice dishes",
    intro:
      "Senegal gave West Africa its rice canon: thieboudienne, onion-lime yassa, and groundnut mafé. This hub collects Senegalese recipes for cooks who want one communal bowl done right.",
    directAnswer:
      "Start with chicken yassa, then attempt thieboudienne when you have a wide pot. Broken or jasmine rice, mustard, lime, and groundnut paste cover most weeknight Senegalese cooking abroad.",
    sections: [
      {
        heading: "Rice, onion, and peanut traditions",
        paragraphs: [
          "Thieboudienne is fish and stuffed vegetables with broken rice. Yassa lifts chicken or fish with caramelised onion, mustard, and citrus. Mafé thickens with groundnut paste for a weeknight stew.",
          "Drinks and sides such as bissap (hibiscus) and thiakry dessert round out festive tables. Browse the Senegal country guide for meal structure and Tabaski customs.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is thieboudienne?",
        a: "Thieboudienne (ceebu jën) is Senegal’s national dish: broken rice cooked in a tomato-tamarind fish broth with stuffed vegetables.",
      },
      {
        q: "Can I make Senegalese yassa without a specialty market?",
        a: "Yes. Chicken, onions, mustard, lime or lemon, and oil are enough for a strong yassa. Smoked paprika or anchovy paste can hint at fermented seafood depth when needed.",
      },
    ],
    featuredSlugs: ["thieboudienne", "chicken-yassa-senegal"],
    countrySlug: "senegal",
    relatedPillars: [
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
      { href: "/ghanaian-recipes", label: "Ghanaian recipes" },
    ],
    relatedCountries: [
      { href: "/country/senegal", label: "Senegal food guide" },
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/ghana", label: "Ghana" },
    ],
  },
  {
    path: "/tanzanian-recipes",
    title: "Tanzanian Food & Recipes: Pilau, Urojo, Nyama Choma",
    description:
      "Tanzanian food guide spanning highland ugali kitchens and Swahili coastal pilau — urojo, biryani, chapati, and nyama choma with diaspora-friendly steps.",
    h1: "Tanzanian Food & Recipes: Pilau, Urojo & Coastal Classics",
    keywords:
      "Tanzanian recipes, Tanzanian food, pilau Tanzania, urojo Zanzibar, nyama choma, Swahili recipes, East African food",
    intro:
      "Tanzanian cooking spans inland ugali pots and Swahili coast spice: coconut milk, cloves, cardamom, and weekend nyama choma. This hub gathers highland and coastal recipes for home cooks.",
    directAnswer:
      "Coast cooks should start with pilau or urojo; inland kitchens begin with ugali and a simple stew. Pilau masala, coconut milk, and maize meal cover most Tanzanian weeknights abroad.",
    sections: [
      {
        heading: "Highlands and Swahili coast",
        paragraphs: [
          "Inland tables centre on ugali with beans, greens, or fish stew. The coast leans into pilau, biryani, mishkaki, and Zanzibar mix (urojo) with tamarind and chickpea flour.",
          "Breakfast often means uji or chai with chapati or mandazi. Festive Eid and wedding tables bring coastal biryani and shared goat.",
        ],
      },
    ],
    faqs: [
      {
        q: "What Tanzanian dish should beginners cook first?",
        a: "Cook pilau or ugali with a simple stew first. Coastal cooks can try urojo when ready for a multi-texture street soup.",
      },
      {
        q: "Is Tanzanian pilau the same as biryani?",
        a: "Related but not identical. Pilau is typically one-pot spiced rice with meat; coastal biryani is more layered. Compare recipes on LadhaQuest to taste both.",
      },
    ],
    featuredSlugs: ["pilau", "urojo-tanzania", "nyama-choma", "biryani-yapwani-tanzania"],
    countrySlug: "tanzania",
    relatedPillars: [
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
      { href: "/african-staple-foods", label: "African staple foods" },
      { href: "/african-diaspora-recipes", label: "Diaspora cooking" },
    ],
    relatedCountries: [
      { href: "/country/tanzania", label: "Tanzania food guide" },
      { href: "/country/kenya", label: "Kenya" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
    ],
  },
  {
    path: "/moroccan-recipes",
    title: "Moroccan Food & Recipes: Tagine, Couscous, Harira",
    description:
      "Moroccan food guide with authentic recipes — tagine, couscous, harira, and breads — plus ras el hanout, preserved lemon tips, and diaspora swaps.",
    h1: "Moroccan Food & Recipes: Tagine, Couscous & Harira",
    keywords:
      "Moroccan recipes, tagine recipe, couscous Morocco, harira, Moroccan food, ras el hanout, preserved lemon",
    intro:
      "Moroccan cuisine balances salt and sweet in slow tagines, Friday couscous, and mint-tea hospitality. This hub collects approachable Moroccan recipes for weeknights and festive tables.",
    directAnswer:
      "Start with a weeknight tagine or harira, then graduate to Friday couscous. Ras el hanout, preserved lemons, medium couscous, and a heavy lidded pot cover most Moroccan cooking abroad.",
    sections: [
      {
        heading: "Tagine, couscous, and bread",
        paragraphs: [
          "Tagines simmer meat or vegetables with spices under a conical lid. Couscous is steamed and served with seven-vegetable broth on Fridays. Khobz bread is the utensil at almost every meal.",
          "Ramadan evenings often open with harira, dates, and sweets. Browse the Morocco country guide for meal structure and festive customs.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need a clay tagine to cook Moroccan food?",
        a: "No. A heavy pot with a tight lid works for most home tagines. Low, slow heat matters more than the vessel shape.",
      },
      {
        q: "What Moroccan dish should beginners cook first?",
        a: "Start with harira or a simple chicken or vegetable tagine, then try couscous when you can manage steaming or a quality instant couscous with homemade broth.",
      },
    ],
    featuredSlugs: ["couscous-morocco", "harira-soup", "tagine"],
    countrySlug: "morocco",
    relatedPillars: [
      { href: "/egyptian-recipes", label: "Egyptian recipes" },
      { href: "/african-staple-foods", label: "African staple foods" },
      { href: "/african-diaspora-recipes", label: "Diaspora cooking" },
    ],
    relatedCountries: [
      { href: "/country/morocco", label: "Morocco food guide" },
      { href: "/country/egypt", label: "Egypt" },
      { href: "/egyptian-recipes", label: "Egyptian recipes" },
    ],
  },
  {
    path: "/zambian-recipes",
    title: "Zambian Food & Recipes: Nshima, Katapa, Relishes",
    description:
      "Zambian food guide centred on nshima with relishes — greens, beans, groundnut stews, and katapa — with diaspora-friendly maize meal tips.",
    h1: "Zambian Food & Recipes: Nshima, Greens & Groundnut Relishes",
    keywords:
      "Zambian recipes, nshima, Zambian food, katapa, ndiwo, African maize meal recipes",
    intro:
      "Zambian cooking is nshima-centred: a firm maize swallow eaten with relish (ndiwo) of greens, beans, fish, or groundnut stews. This hub gathers everyday Zambian recipes for home cooks.",
    directAnswer:
      "Cook nshima first, then add a greens relish or groundnut stew. Fine white maize meal, peanut butter or groundnuts, and leafy greens cover most Zambian weeknights abroad.",
    sections: [
      {
        heading: "Nshima and ndiwo",
        paragraphs: [
          "Nshima is the daily swallow. Relishes range from simple tomato-onion greens to kapenta fish, beans, and cassava-leaf katapa. Weekend tables may add grilled fish or chicken.",
          "Independence and wedding gatherings pile nshima high with several relishes. Each recipe lists swaps when cassava leaves or dried fish are hard to find.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is nshima?",
        a: "Nshima is Zambia’s firm maize-meal swallow, eaten by hand with relish. It is closely related to ugali, pap, and sadza across Southern and Eastern Africa.",
      },
      {
        q: "What should beginners cook first from Zambia?",
        a: "Start with nshima plus a tomato-onion greens relish or a simple groundnut stew, then try katapa-style cassava leaf or spinach dishes.",
      },
    ],
    featuredSlugs: ["nshima-zambia", "katapa-zambia", "lumanda-zambia"],
    countrySlug: "zambia",
    relatedPillars: [
      { href: "/african-staple-foods", label: "African staple foods" },
      { href: "/south-african-recipes", label: "South African recipes" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
    ],
    relatedCountries: [
      { href: "/country/zambia", label: "Zambia food guide" },
      { href: "/country/south-africa", label: "South Africa" },
      { href: "/country/tanzania", label: "Tanzania" },
    ],
  },
  {
    path: "/west-african-recipes",
    title: "West African Food: Jollof, Fufu & Stews",
    description:
      "West African food from Nigeria, Ghana, Senegal and beyond — jollof rice, fufu, thieboudienne, peanut soups, and pepper stews with local names.",
    h1: "West African Food & Recipes: Jollof, Fufu, Peanut Soups & Coastal Classics",
    keywords:
      "West African recipes, Nigerian food, Ghanaian food, Senegalese recipes, jollof rice recipe, fufu recipe West Africa",
    intro:
      "West Africa is a rice, pepper, palm oil, and swallow region — from Nigerian party jollof to Senegalese thieboudienne and Ghanaian groundnut soup. Use this regional hub to discover recipes by country and technique.",
    directAnswer:
      "West African recipes often feature jollof or broken rice, pepper sauces, peanut or seed-thickened soups, and swallows such as fufu, eba, or banku. Pick a country hub, then cook a rice dish or soup first.",
    sections: [
      {
        heading: "Regional flavors that travel well",
        paragraphs: [
          "Nigeria and Ghana share jollof debates and pepper bases. Senegal’s thieboudienne is a one-pot fish and rice landmark. Sierra Leone, Liberia, Côte d’Ivoire, and others extend cassava-leaf and peanut traditions.",
          "For diaspora cooks, prioritize blender sauces, pantry spices, and substitutions listed on each recipe so you can cook without a full African market nearby.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the difference between Nigerian and Ghanaian jollof?",
        a: "Both are tomato-pepper rice dishes, but techniques, spice blends, and side pairings differ by household and country. Compare recipes from each country hub to taste the contrast.",
      },
      {
        q: "What is fufu in West African cooking?",
        a: "Fufu is a smooth swallow made from cassava, plantain, yam, or mixes, used to scoop soups and stews. Texture matters as much as flavor.",
      },
    ],
    featuredSlugs: [
      "jollof-rice-nigeria",
      "egusi-soup-nigeria",
      "banku-and-tilapia-ghana",
      "chicken-yassa-senegal",
    ],
    continent: "Africa",
    relatedPillars: [
      { href: "/guides/jollof-by-country", label: "Jollof by country" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
      { href: "/ghanaian-recipes", label: "Ghanaian recipes" },
      { href: "/senegalese-recipes", label: "Senegalese recipes" },
      { href: "/east-african-recipes", label: "East African food" },
      { href: "/sahel-recipes", label: "Sahel cuisine" },
      { href: "/african-staple-foods", label: "Staple foods" },
    ],
    relatedCountries: [
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/ghana", label: "Ghana" },
      { href: "/country/senegal", label: "Senegal" },
      { href: "/country/liberia", label: "Liberia" },
    ],
  },
  {
    path: "/african-staple-foods",
    title: "African Staple Foods | Ugali, Fufu, Injera, Rice & More",
    description:
      "Learn African staple foods — ugali, fufu, injera, jollof rice, yams, and cassava — with recipes, definitions, and cooking guides.",
    h1: "African Staple Foods: What to Cook and How They Differ",
    keywords:
      "African staple foods, African food recipes, traditional African dishes, what is ugali made of, fufu recipe, injera, cassava recipes African",
    intro:
      "Staple foods carry African meals: maize swallows, cassava doughs, teff flatbreads, rice pots, and yam. This guide explains the staples and links to authentic recipes.",
    directAnswer:
      "Major African staples include ugali (maize), fufu (cassava/plantain/yam), injera (teff), jollof and thieboudienne (rice), and pap or sadza across Southern Africa. Choose the staple that matches the sauce you want to scoop.",
    sections: [
      {
        heading: "Swallows, breads, and rice pots",
        paragraphs: [
          "Ugali, pap, sadza, and nsima are maize porridges with regional names. Fufu and banku bring fermented or pounded textures. Injera is a sour flatbread platter. Rice dishes dominate West African celebrations and Senegalese tables.",
          "Compare ugali vs fufu when you are deciding which starch fits a stew, and browse country hubs for local serving customs.",
        ],
      },
      {
        heading: "Cassava, yam, and plantain",
        paragraphs: [
          "Cassava leaves, boiled yam, fried plantain, and gari expand the staple map beyond maize and rice. Many recipes include diaspora swaps so you can cook with supermarket produce.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is ugali made of?",
        a: "Ugali is typically made from white maize flour (mealie meal) cooked with water into a firm porridge that can be sliced or scooped.",
      },
      {
        q: "Is fufu the same as ugali?",
        a: "No. Ugali is usually maize-based and firm; fufu is often cassava, plantain, or yam based and smoother. See our comparison guide for textures and pairings.",
      },
    ],
    featuredSlugs: [
      "beef-stew-ugali-kenya",
      "injera",
      "jollof-rice-nigeria",
      "banku-and-tilapia-ghana",
    ],
    relatedPillars: [
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
      { href: "/guides/jollof-by-country", label: "Jollof by country" },
      { href: "/guides/injera-vs-canjeero-vs-lahoh", label: "Injera vs canjeero vs lahoh" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
    relatedCountries: [
      { href: "/country/kenya", label: "Kenya" },
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/ethiopia", label: "Ethiopia" },
      { href: "/country/ghana", label: "Ghana" },
    ],
  },
  {
    path: "/vegetarian-african-recipes",
    title: "Vegetarian & Vegan African Recipes | Plant-Based Meals",
    description:
      "Vegetarian African recipes and vegan African food ideas — Ethiopian fasting dishes, bean stews, plantain plates, and greens.",
    h1: "Vegetarian and Vegan African Recipes",
    keywords:
      "vegetarian African recipes, vegan African food, vegan African recipes, African vegetarian dishes, vegan Ethiopian recipes, African bean stew, plantain recipes vegan, gluten-free African recipes",
    intro:
      "African vegetarian cooking is not an afterthought — fasting traditions, bean stews, greens, and plantain dishes make complete meals. This collection highlights plant-forward African recipes.",
    directAnswer:
      "Strong vegetarian African recipes include Ethiopian lentil and chickpea wot, Kenyan githeri or sukuma wiki, West African bean stews, peanut soups without meat, and plantain sides. Many are naturally vegan.",
    sections: [
      {
        heading: "Fasting kitchens and everyday greens",
        paragraphs: [
          "Ethiopia and Eritrea offer deep vegan technique. Across East and Southern Africa, collards, beans, and maize create filling plates. West African red red, bean porridge, and vegetable soups travel well for meal prep.",
          "Filter recipes carefully for stock or fish powder if you need fully vegan results, and use our ingredient swaps for specialty spices.",
        ],
      },
    ],
    faqs: [
      {
        q: "What are good vegan Ethiopian recipes?",
        a: "Misir wot (red lentils), shiro, gomen (greens), and cabbage dishes served with injera are classic fasting-plate staples.",
      },
      {
        q: "Can African stews be made without meat?",
        a: "Yes. Peanut soups, bean stews, egusi with mushrooms, and tomato-pepper sauces work with vegetables and legumes when recipes are adapted carefully.",
      },
    ],
    featuredSlugs: ["injera", "sukuma-wiki-kenya", "shiro-wat-ethiopia", "misir-wat-ethiopia"],
    dietTag: "vegetarian",
    relatedPillars: [
      { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
      { href: "/african-ingredients", label: "Ingredient swaps" },
      { href: "/african-diaspora-recipes", label: "Cook African food abroad" },
    ],
  },
  {
    path: "/african-ingredients",
    title: "African Ingredients & Substitutions | Spices, Staples, Swaps",
    description:
      "African ingredients guide covering egusi, berbere, suya spice, cassava leaves, and practical substitutes for diaspora cooking.",
    h1: "African Ingredients, Spices & Food Substitutes",
    keywords:
      "African ingredients, African spices, African food substitutes, substitute for egusi, substitute for palm oil, cassava leaf substitute, spinach instead of bitterleaf, where to buy fonio, substitute for berbere, what is egusi, suya spice substitute, African cooking ingredients list",
    intro:
      "Knowing African ingredients — and what to use when you cannot find them — is the competitive edge for diaspora cooks. This guide pairs definitions with substitutions and recipe links.",
    directAnswer:
      "Essential African ingredients include egusi, berbere, suya spice, palm oil, iru, teff, cassava leaves, and plantain. When specialty stores are unavailable, use the swaps listed on each recipe and in our substitution graph.",
    sections: [
      {
        heading: "Specialty items worth hunting",
        paragraphs: [
          "Egusi (melon seeds) thickens Nigerian soups. Berbere powers Ethiopian stews. Suya spice coats grilled meats. Palm oil, fermented locust beans (iru/dawadawa), and dried fish build depth that salt alone cannot replace.",
          "Start with a short shopping list: one oil, one spice blend, one leafy green or seed thickener, then expand as you cook more often.",
        ],
      },
      {
        heading: "Where to buy African food online or locally",
        paragraphs: [
          "Look for African, Caribbean, or international markets, then online specialty grocers for dried goods. Fresh cassava leaves and certain fermented products may need frozen or dried forms abroad.",
          "Use the interactive ingredients browser for categories, and open recipe pages for market-aware substitutions while you cook.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is egusi?",
        a: "Egusi are melon seeds ground and used to thicken West African soups. Pumpkin seeds are a common diaspora substitute with a milder flavor.",
      },
      {
        q: "What can I use instead of berbere?",
        a: "A mix of paprika, cayenne, garlic, ginger, and warm spices approximates heat and color. Buy jarred berbere when you can for authenticity.",
      },
      {
        q: "Is there a suya spice substitute?",
        a: "Blend ground peanuts or peanut powder with paprika, cayenne, ginger, onion powder, and salt. It will be close for home grilling.",
      },
      {
        q: "What is a substitute for egusi?",
        a: "Toasted pumpkin seeds are the usual diaspora swap for ground egusi. Sunflower seeds also thicken the soup, though the flavour is milder.",
      },
      {
        q: "What is a substitute for palm oil?",
        a: "Vegetable oil plus a pinch of paprika restores colour for everyday cooking. Coconut oil works in some stews but changes the flavour.",
      },
      {
        q: "What is a cassava leaf substitute?",
        a: "Spinach, collards, or kale can replace cassava leaves in a stew. They cook faster and taste milder, so reduce the simmer time.",
      },
      {
        q: "Can I use spinach instead of bitterleaf?",
        a: "Spinach is the common stand-in when bitterleaf is unavailable. Wash bitterleaf thoroughly when you can find it frozen or dried, because the bitterness is part of ndolé and similar soups.",
      },
      {
        q: "Where to buy fonio?",
        a: "Look in African or Caribbean grocers, then online specialty shops that sell West African grains. Some health-food stores stock fonio as an ancient grain.",
      },
    ],
    featuredSlugs: ["egusi-soup-nigeria", "doro-wat-ethiopia", "suya"],
    relatedPillars: [
      { href: "/ingredients", label: "Browse ingredients tool" },
      { href: "/african-diaspora-recipes", label: "Diaspora cooking guide" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
  },
  {
    path: "/african-diaspora-recipes",
    title: "African Diaspora Recipes | Cook Authentic Food Abroad",
    description:
      "African recipes for the diaspora — local dish names, supermarket swaps, US/UK/EU grocery tips, meal prep, and authentic methods you can cook tonight.",
    h1: "African Diaspora Recipes: Cook Authentic Food Abroad",
    keywords:
      "African diaspora recipes, African food abroad, African recipes for beginners, African recipes with easy to find ingredients, how to cook African food in the US, African meal prep ideas, African grocery store recipes, cook African food in UK",
    intro:
      "Cooking African food outside the continent should feel possible on a weeknight. This hub is built for diaspora kitchens: local names you grew up with, supermarket-first ingredients, and substitutions that keep flavor honest in the US, UK, Canada, EU, and Gulf.",
    directAnswer:
      "To cook African food abroad, start with dishes that use supermarket staples — tomato-pepper rice, bean stews, greens, grilled marinades — then add one specialty spice or seed at a time. Search by the name you know at home (nsima, mafé, thieb, moi moi); LadhaQuest maps local names and lists swaps for hard-to-find items.",
    sections: [
      {
        heading: "Search by the name you know",
        paragraphs: [
          "Diaspora cooks often search under village, market, or colonial-era spellings. On LadhaQuest, recipes surface local and native names alongside English titles — nsima/nshima, ceebu jen/thieboudienne, mafé/peanut stew, moi moi/moin moin — so you land on the dish your family actually cooks.",
          "Use AI search or the recipe index and type the local name first. Country hubs (Kenya, Nigeria, Senegal, Ethiopia, South Africa) deepen context when you want regional technique, not just a generic “African stew.”",
        ],
      },
      {
        heading: "A practical diaspora pantry",
        paragraphs: [
          "Stock maize flour or fine cornmeal for ugali-style swallows, good paprika and cayenne, natural peanut butter for groundnut soups, canned tomatoes, onions, garlic, ginger, and frozen greens. Add egusi, berbere, suya spice, dried crayfish, or palm oil when you find an African or Caribbean market.",
          "Meal prep works well with stews and sauces: cook once, refrigerate, and rotate rice, chapati, or store-bought flatbreads through the week. Freeze pepper bases and peanut soups in portions.",
        ],
      },
      {
        heading: "Grocery strategy by city type",
        paragraphs: [
          "In large metros (London, NYC, Toronto, Paris, Houston), start at African, Caribbean, or Middle Eastern grocers for egusi, dried fish, cassava leaves, and spice blends — then fill gaps at mainstream chains.",
          "In smaller towns, prioritize recipes with listed substitutions: spinach for ugwu or cassava leaves, pumpkin seeds for egusi, chili flakes plus smoked paprika for suya heat, and polenta for ugali when white maize flour is scarce. The ingredients pillar maps each swap with notes.",
        ],
      },
      {
        heading: "Beginner African cooking path",
        paragraphs: [
          "Week 1: jollof or a simple tomato stew. Week 2: ugali (or nsima/sadza) with greens. Week 3: peanut soup (mafé) or beans. Week 4: an Ethiopian lentil wot with store-bought injera if needed. Use country hubs for cultural context and cook mode for hands-free steps.",
        ],
      },
      {
        heading: "Keep taste memory without gatekeeping",
        paragraphs: [
          "Authenticity here means recognizable technique and seasoning — not punishing cooks who lack a full Lagos or Nairobi market. Each recipe page pairs local names, ethnic or regional notes when known, and diaspora-friendly swaps so the dish stays itself while still getting onto the table.",
        ],
      },
    ],
    faqs: [
      {
        q: "How do I cook African food in the US with local groceries?",
        a: "Choose recipes with listed substitutions, shop international aisles for spices, and use frozen greens or spinach when cassava leaves or ugwu are unavailable. Start with jollof, stews, beans, and grilled marinades before specialty swallows.",
      },
      {
        q: "What African meal prep ideas work for busy weeks?",
        a: "Batch tomato-pepper bases, peanut soups, and bean stews. Pair with rice, store-bought chapati, or quick ugali during the week. Freeze sauce portions for 2–3 months.",
      },
      {
        q: "Why do African dishes have so many different names?",
        a: "The same staple often travels under local, colonial, and diaspora spellings — nsima vs nshima, thieb vs ceebu jen, moi moi vs moin moin. LadhaQuest indexes those aliases so search finds the right recipe without forcing one English label.",
      },
      {
        q: "Where should I shop for African ingredients abroad?",
        a: "African and Caribbean grocers first for seeds, dried fish, and spice blends; then mainstream stores for produce, rice, peanut butter, and frozen greens. See the African ingredients guide for item-by-item substitutes.",
      },
    ],
    featuredSlugs: [
      "jollof-rice-nigeria",
      "beef-stew-ugali-kenya",
      "chicken-yassa-senegal",
      "bobotie",
      "egusi-soup-nigeria",
      "doro-wat-ethiopia",
    ],
    relatedPillars: [
      { href: "/african-ingredients", label: "Ingredients & swaps" },
      { href: "/african-recipes-uk", label: "UK diaspora kitchen" },
      { href: "/african-recipes-canada", label: "Canada diaspora kitchen" },
      { href: "/african-recipes-australia", label: "Australia diaspora kitchen" },
      { href: "/african-recipes-germany", label: "Germany diaspora kitchen" },
      { href: "/african-recipes-sweden", label: "Sweden diaspora kitchen" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/vegetarian-african-recipes", label: "Vegetarian options" },
      { href: "/academy", label: "Cooking Academy" },
    ],
  },
  {
    path: "/african-recipes-uk",
    title: "African Recipes UK | Diaspora Cooking Guide",
    description:
      "Cook African food in the UK: Tesco/Asda swaps, African shops in London and Manchester, and recipes that work on a British weeknight.",
    h1: "African Recipes for UK Kitchens",
    keywords:
      "African recipes UK, Nigerian food London, African grocery UK, cook jollof in UK, African ingredients Tesco",
    intro:
      "From Brixton to Birmingham, UK diaspora kitchens already know the shops — this hub maps supermarket-first African recipes and when to make the trip to an African or Caribbean grocer.",
    directAnswer:
      "In the UK, start with jollof, stews, beans, and ugali-style swallows using supermarket tomatoes, peppers, peanut butter, and frozen greens; add egusi, palm oil, or dried fish from African/Caribbean shops when you can.",
    sections: [
      {
        heading: "Where to shop in the UK",
        paragraphs: [
          "Large cities: African and Caribbean grocers for egusi, stockfish, palm oil, and spice blends. Chains cover rice, tomatoes, scotch bonnets (or habaneros), spinach, and natural peanut butter.",
          "Smaller towns: lean on recipes with listed substitutions — pumpkin seeds for egusi, smoked paprika plus chili for suya heat, and polenta when white maize flour is scarce.",
        ],
      },
      {
        heading: "Weeknight UK cooking path",
        paragraphs: [
          "Batch a tomato-pepper base on Sunday. Rotate Nigerian jollof, Ghanaian waakye-style rice and beans, Senegalese yassa, and a peanut stew through the week with store-bought chapati or quick rice.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I cook Nigerian food with Tesco ingredients?",
        a: "Yes for many stews and rice dishes. Specialty items (egusi, dried crayfish, palm oil) are easier from African shops; LadhaQuest recipes list swaps when you cannot find them.",
      },
    ],
    featuredSlugs: ["jollof-rice-nigeria", "egusi-soup-nigeria", "waakye-ghana", "chicken-yassa-senegal"],
    relatedPillars: [
      { href: "/african-diaspora-recipes", label: "All diaspora cooking" },
      { href: "/african-ingredients", label: "Ingredients & swaps" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
      { href: "/african-recipes-canada", label: "Canada diaspora kitchen" },
      { href: "/african-recipes-australia", label: "Australia diaspora kitchen" },
      { href: "/african-recipes-germany", label: "Germany diaspora kitchen" },
      { href: "/african-recipes-sweden", label: "Sweden diaspora kitchen" },
    ],
  },
  {
    path: "/african-recipes-canada",
    title: "African Recipes Canada | Diaspora Cooking Guide",
    description:
      "African recipes for Canadian kitchens — supermarket swaps, city grocer tips, and authentic methods for cold-weather meal prep.",
    h1: "African Recipes for Canadian Kitchens",
    keywords:
      "African recipes Canada, Nigerian food Toronto, African grocery Canada, cook African food in Canada",
    intro:
      "Toronto, Calgary, Ottawa, and beyond: cook African food with a freezer-friendly meal-prep mindset and clear substitution lists for Canadian grocery aisles.",
    directAnswer:
      "Canadian cooks should batch stews and pepper bases for the freezer, use international aisles for spices, and visit African/Caribbean markets for egusi, dried fish, and cassava leaves when available.",
    sections: [
      {
        heading: "Cold-climate meal prep",
        paragraphs: [
          "Peanut soups, bean stews, and tomato-pepper bases freeze well for 2–3 months. Pair with rice, store flatbreads, or quick ugali on weeknights.",
        ],
      },
      {
        heading: "City grocer strategy",
        paragraphs: [
          "In Toronto and Montreal, African and Caribbean markets cover specialty items. Elsewhere, prioritize recipes with diaspora swaps and mail-order spice blends when needed.",
        ],
      },
    ],
    faqs: [
      {
        q: "What African dishes work for Canadian meal prep?",
        a: "Egusi and peanut soups, bean stews, jollof sauce bases, and Ethiopian lentil wots — freeze portions and reheat with fresh rice or injera.",
      },
    ],
    featuredSlugs: ["egusi-soup-nigeria", "doro-wat-ethiopia", "bobotie", "moi-moi-nigeria"],
    relatedPillars: [
      { href: "/african-diaspora-recipes", label: "All diaspora cooking" },
      { href: "/african-ingredients", label: "Ingredients & swaps" },
      { href: "/african-recipes-uk", label: "UK diaspora kitchen" },
      { href: "/african-recipes-australia", label: "Australia diaspora kitchen" },
      { href: "/african-recipes-germany", label: "Germany diaspora kitchen" },
      { href: "/african-recipes-sweden", label: "Sweden diaspora kitchen" },
    ],
  },
  {
    path: "/african-recipes-australia",
    title: "African Recipes Australia | Diaspora Cooking Guide",
    description:
      "Cook African food in Australia: Coles/Woolworths swaps, African shops in Sydney and Melbourne, and weekend braai-friendly recipes.",
    h1: "African Recipes for Australian Kitchens",
    keywords:
      "African recipes Australia, Nigerian food Sydney, African grocery Melbourne, cook jollof Australia",
    intro:
      "Australian diaspora cooks often juggle long distances to specialty shops — this hub prioritises supermarket-first recipes and weekend market runs for spice restocks.",
    directAnswer:
      "Use Coles/Woolworths for tomatoes, peppers, peanut butter, and greens; schedule African grocery trips for egusi, palm oil, and dried fish; cook jollof, stews, and braai-friendly marinades in between.",
    sections: [
      {
        heading: "Supermarket-first dishes",
        paragraphs: [
          "Jollof, yassa, peanut stew, and South African-style mince dishes travel well with Australian produce. Save specialty swallows for weeks when you have cassava flour or plantain.",
        ],
      },
    ],
    faqs: [
      {
        q: "Where do I buy African ingredients in Australia?",
        a: "Sydney and Melbourne African/Caribbean grocers first; otherwise use listed substitutions and international spice aisles.",
      },
    ],
    featuredSlugs: ["jollof-rice-nigeria", "chicken-yassa-senegal", "bobotie", "akara-nigeria"],
    relatedPillars: [
      { href: "/african-diaspora-recipes", label: "All diaspora cooking" },
      { href: "/south-african-recipes", label: "South African recipes" },
      { href: "/african-recipes-uk", label: "UK diaspora kitchen" },
      { href: "/african-recipes-canada", label: "Canada diaspora kitchen" },
      { href: "/african-recipes-germany", label: "Germany diaspora kitchen" },
      { href: "/african-recipes-sweden", label: "Sweden diaspora kitchen" },
    ],
  },
  {
    path: "/african-recipes-germany",
    title: "African Recipes Germany | Diaspora Cooking Guide",
    description:
      "African recipes for Germany: supermarket swaps, Afro shops, and dishes that work with metric kitchens and busy Wochenpläne.",
    h1: "African Recipes for German Kitchens",
    keywords:
      "African recipes Germany, Nigerian food Berlin, Afro Shop Zutaten, afrikanisch kochen Deutschland",
    intro:
      "Berlin, Hamburg, Frankfurt, and smaller cities: cook with metric measures, Afro-Shop runs for specialty items, and German supermarket staples for everyday stews and rice.",
    directAnswer:
      "Shop Rewe/Edeka for produce and peanut butter; use Afro shops for egusi, palm oil, and dried fish; cook tomato-pepper stews, jollof, and peanut soups that freeze well for the work week.",
    sections: [
      {
        heading: "Metric cook mode",
        paragraphs: [
          "LadhaQuest Cook Mode toggles metric units — useful when German packaging is already in grams and millilitres. Scale servings for family or meal prep boxes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Kann ich afrikanisch mit Supermarkt-Zutaten kochen?",
        a: "Ja — viele Eintöpfe und Reisgerichte funktionieren mit Tomaten, Paprika, Erdnussbutter und Blattgemüse. Spezialitäten holst du im Afro Shop nach.",
      },
    ],
    featuredSlugs: ["jollof-rice-nigeria", "egusi-soup-nigeria", "thieboudienne", "attieke-ci"],
    relatedPillars: [
      { href: "/african-diaspora-recipes", label: "All diaspora cooking" },
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/african-recipes-uk", label: "UK diaspora kitchen" },
      { href: "/african-recipes-canada", label: "Canada diaspora kitchen" },
      { href: "/african-recipes-australia", label: "Australia diaspora kitchen" },
      { href: "/african-recipes-sweden", label: "Sweden diaspora kitchen" },
    ],
  },
  {
    path: "/african-recipes-sweden",
    title: "African Recipes Sweden | Diaspora Cooking Guide",
    description:
      "African recipes for Sweden: ICA/Willys swaps, Stockholm Afro shops, and freezer-friendly stews for long winters.",
    h1: "African Recipes for Swedish Kitchens",
    keywords:
      "African recipes Sweden, Nigerian food Stockholm, Afro shop Sverige, laga afrikansk mat",
    intro:
      "Swedish kitchens benefit from freezer culture — batch African stews once, then rotate rice and flatbreads through dark-season weeknights.",
    directAnswer:
      "Use ICA/Willys for tomatoes, peppers, peanut butter, and frozen greens; visit Afro shops in larger cities for egusi and spice blends; freeze soup and stew portions for the week.",
    sections: [
      {
        heading: "Winter batch cooking",
        paragraphs: [
          "Peanut soups, bean puddings (moi moi) made ahead, and Ethiopian lentil wots suit Swedish meal-prep habits. Keep berbere and chili blends in the pantry.",
        ],
      },
    ],
    faqs: [
      {
        q: "Which African dishes freeze well in Sweden?",
        a: "Peanut stews, tomato-pepper bases, bean stews, and most braised meats. Cool fully, portion, and freeze up to three months.",
      },
    ],
    featuredSlugs: ["doro-wat-ethiopia", "egusi-soup-nigeria", "moi-moi-nigeria", "pilau-kenya"],
    relatedPillars: [
      { href: "/african-diaspora-recipes", label: "All diaspora cooking" },
      { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
      { href: "/african-recipes-uk", label: "UK diaspora kitchen" },
      { href: "/african-recipes-canada", label: "Canada diaspora kitchen" },
      { href: "/african-recipes-australia", label: "Australia diaspora kitchen" },
      { href: "/african-recipes-germany", label: "Germany diaspora kitchen" },
    ],
  },
  ...KEYWORD_SEO_PILLARS,
];

/** @type {Map<string, SeoPillar>} */
const byPath = new Map(SEO_PILLARS.map((p) => [p.path, p]));

/** @param {string} path */
export function getSeoPillar(path) {
  if (!path) return null;
  const key = path.startsWith("/") ? path : `/${path}`;
  return byPath.get(key) || null;
}

export function listSeoPillarPaths() {
  return SEO_PILLARS.map((p) => p.path);
}
