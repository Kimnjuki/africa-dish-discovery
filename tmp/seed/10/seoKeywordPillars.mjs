/**
 * Keyword-cluster pillars added from African food demand research.
 * Regional, cuisine, and intent hubs that were missing from the original set.
 * Volumes in the research were third-party estimates — these pages target the queries, not the numbers.
 */

/**
 * @typedef {import("./seoPillars.mjs").SeoPillar} SeoPillar
 */

/** @type {object[]} */
export const KEYWORD_SEO_PILLARS = [
  {
    path: "/east-african-recipes",
    title: "East African Food: Injera, Ugali & Pilau",
    description:
      "East African food from Ethiopia, Kenya, Tanzania, Uganda and the Horn — injera, ugali, pilau, nyama choma, and coconut-coast plates.",
    h1: "East African Food & Recipes: Injera, Ugali, Pilau & Street Classics",
    keywords:
      "East African food, East African recipes, Ethiopian food, Kenyan food, ugali recipe, injera recipe, pilau, nyama choma, chapati, sukuma wiki, matoke",
    intro:
      "East African cooking splits between highland staples and the Swahili coast. Injera and wot sit beside ugali, sukuma wiki, pilau, chapati, and grilled nyama choma. This hub gathers those landmark recipes in one place.",
    directAnswer:
      "East African recipes usually start with a starch — injera, ugali, rice, or chapati — then add a stew, greens, or grilled meat. Cook injera or ugali first if you want the plates people search for most.",
    sections: [
      {
        heading: "Highlands, lakes, and the spice coast",
        paragraphs: [
          "Ethiopia and Eritrea build meals around teff injera and spiced wots. Kenya, Tanzania, and Uganda lean on maize ugali, greens, beans, and grilled meat. The Swahili coast adds coconut, pilau masala, and seafood.",
          "Uji, mandazi, and chapati cover breakfast and tea. Use the country guides when you want pantry notes and meal structure beyond a single dish.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the most popular East African food?",
        a: "Injera with wot, ugali with sukuma wiki, pilau, and nyama choma are the dishes most cooks look up first. Breakfast often means uji, mandazi, or leftover stew with bread.",
      },
      {
        q: "Is ugali the same across East Africa?",
        a: "The idea is shared — a firm maize porridge — but names and texture shift: ugali in Kenya and Tanzania, posho in Uganda, and related porridges farther south.",
      },
    ],
    featuredSlugs: [
      "injera",
      "doro-wat-ethiopia",
      "ugali-tanzania",
      "nyama-choma",
      "pilau-kenya",
      "chapati",
      "sukuma-wiki-kenya",
      "matoke-uganda",
    ],
    countrySlugs: [
      "kenya",
      "tanzania",
      "uganda",
      "ethiopia",
      "eritrea",
      "somalia",
      "rwanda",
      "burundi",
      "djibouti",
      "south-sudan",
    ],
    relatedPillars: [
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
      { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
      { href: "/tanzanian-recipes", label: "Tanzanian recipes" },
      { href: "/african-staple-foods", label: "Staple foods" },
    ],
    relatedCountries: [
      { href: "/country/kenya", label: "Kenya" },
      { href: "/country/ethiopia", label: "Ethiopia" },
      { href: "/country/tanzania", label: "Tanzania" },
      { href: "/country/uganda", label: "Uganda" },
    ],
  },
  {
    path: "/central-african-recipes",
    title: "Central African Cuisine: Pondu, Ndolé, Moambe",
    description:
      "Central African cuisine from Cameroon, Congo, Gabon and neighbours — cassava-leaf stews, ndolé, moambe chicken, kwanga, and forest greens.",
    h1: "Central African Cuisine: Cassava Leaves, Forest Greens & Palm Stews",
    keywords:
      "Central African cuisine, Central African food, Congolese food, Cameroonian food, pondu, saka-saka, ndole, moambe chicken, kwanga, eru, cassava leaves",
    intro:
      "Central African kitchens cook cassava in every form: leaves as pondu or saka-saka, dough as fufu or kwanga, and palm-nut sauces such as moambe. Cameroon adds ndolé, eru, and poulet DG.",
    directAnswer:
      "Start with a cassava-leaf stew or moambe chicken, then add a swallow such as fufu, kwanga, or bobolo. Those plates cover the core of Congolese, Cameroonian, and Gabonese home cooking.",
    sections: [
      {
        heading: "Leaves, palm fruit, and fermented cassava",
        paragraphs: [
          "Pondu and saka-saka simmer cassava leaves with palm oil, fish, or meat. Ndolé uses bitterleaf and groundnuts. Moambe and poulet nyembwe build sauce from palm fruit.",
          "Kwanga, chikwangue, bobolo, and miondo are fermented cassava breads. Several of those names are still thin in English search, which is why this hub exists.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is Central African food known for?",
        a: "Cassava leaves, palm-nut sauces, smoked fish, and fermented cassava breads. Cameroonian ndolé and Congolese pondu are the dishes most visitors recognise first.",
      },
      {
        q: "Is saka-saka the same as pondu?",
        a: "They are closely related cassava-leaf stews. Names change by country: pondu is common in the Congos, saka-saka in both Congos and parts of Central Africa.",
      },
    ],
    featuredSlugs: [
      "pondu-drc",
      "ndole-cameroon",
      "moambe-chicken-drc",
      "eru-cameroon",
      "kwanga-drc",
      "nyembwe-chicken-gabon",
      "poulet-dg-cameroon",
      "calulu-angola",
    ],
    countrySlugs: [
      "cameroon",
      "democratic-republic-of-the-congo",
      "republic-of-the-congo",
      "gabon",
      "central-african-republic",
      "chad",
      "equatorial-guinea",
      "angola",
      "sao-tome-and-principe",
    ],
    relatedPillars: [
      { href: "/cameroonian-recipes", label: "Cameroonian recipes" },
      { href: "/congolese-recipes", label: "Congolese recipes" },
      { href: "/sahel-recipes", label: "Sahel cuisine" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
    relatedCountries: [
      { href: "/country/cameroon", label: "Cameroon" },
      { href: "/country/democratic-republic-of-the-congo", label: "DR Congo" },
      { href: "/country/republic-of-the-congo", label: "Republic of the Congo" },
      { href: "/country/gabon", label: "Gabon" },
    ],
  },
  {
    path: "/sahel-recipes",
    title: "Sahel Cuisine: Tô, Millet, Kilishi & Bissap",
    description:
      "Sahel cuisine from Mali, Niger, Burkina Faso, Chad, Mauritania and Sudan — tô, millet couscous, kilishi, riz gras, kisra, and bissap.",
    h1: "Sahel Cuisine & Recipes: Millet Staples, Grilled Meat & Hibiscus Drinks",
    keywords:
      "Sahel cuisine, Sahel food, Malian food, Chadian food, Burkinabe food, tô, dambou, kilishi, riz gras, kisra, bissap, fura da nono, millet recipes",
    intro:
      "Sahel cooking is built on millet, sorghum, grilled meat, and soured milk drinks. English-language coverage is thinner than for jollof or tagine, so this hub collects the dishes cooks actually search once they look past the coast.",
    directAnswer:
      "Cook tô or kisra with a leaf or okra sauce, try riz gras or dambou for a one-pot meal, and pour bissap or fura da nono with the meal. Those staples define Sahel home cooking.",
    sections: [
      {
        heading: "Millet, sorghum, and market grills",
        paragraphs: [
          "Tô is the daily millet or sorghum swallow. Dambou steams millet couscous with greens. Kilishi is the spiced dried meat of Niger and northern Nigeria. Riz gras is Burkina Faso’s tomato rice.",
          "Drinks matter as much as stews: bissap, zoom-koom, dégué, and fura da nono. Open the country guides for Mali, Chad, Burkina Faso, Niger, and Sudan when you want a full table.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is Sahel food?",
        a: "Sahel cuisine uses millet, sorghum, cowpea, dried meat, and soured milk. Tô, kisra, dambou, kilishi, and hibiscus drinks are the landmarks.",
      },
      {
        q: "What can I use if I cannot find millet flour?",
        a: "Fine sorghum flour is the closest swap for many porridges. For tô, some cooks use maize meal in a pinch, but the flavour and colour will change.",
      },
    ],
    featuredSlugs: [
      "to-burkina-faso",
      "dambou-niger",
      "kilishi-niger",
      "riz-gras-burkina-faso",
      "fakoye-mali",
      "kisra-sudan",
      "thieboudienne",
      "bissap-senegal",
    ],
    countrySlugs: [
      "mali",
      "niger",
      "burkina-faso",
      "chad",
      "mauritania",
      "senegal",
      "sudan",
      "gambia",
    ],
    relatedPillars: [
      { href: "/malian-recipes", label: "Malian recipes" },
      { href: "/burkinabe-recipes", label: "Burkinabè recipes" },
      { href: "/chadian-recipes", label: "Chadian recipes" },
      { href: "/senegalese-recipes", label: "Senegalese recipes" },
    ],
    relatedCountries: [
      { href: "/country/mali", label: "Mali" },
      { href: "/country/niger", label: "Niger" },
      { href: "/country/burkina-faso", label: "Burkina Faso" },
      { href: "/country/chad", label: "Chad" },
    ],
  },
  {
    path: "/north-african-recipes",
    title: "North African Food: Tagine, Couscous, Koshari",
    description:
      "North African food from Morocco, Egypt, Algeria, Tunisia and Libya — tagine, couscous, harira, ful medames, koshari, and chakchouka.",
    h1: "North African Food & Recipes: Tagine, Couscous, Ful & Street Plates",
    keywords:
      "North African food, Moroccan couscous, tagine recipe, harira, koshari, ful medames, chakchouka, shakshuka, Egyptian food, Maghreb recipes",
    intro:
      "North African cooking runs from Maghreb tagines and Friday couscous to Egyptian ful, koshari, and ta’ameya. This hub collects the high-demand plates that sit between African and Mediterranean search.",
    directAnswer:
      "Start with Moroccan couscous or a simple tagine, then try Egyptian koshari or ful. Harira and chakchouka cover soup and breakfast. Those dishes match the queries people actually type.",
    sections: [
      {
        heading: "Maghreb pots and Nile staples",
        paragraphs: [
          "Tagine and couscous carry Morocco, Algeria, and Tunisia. Harira is the tomato-lentil soup of Ramadan tables. Egypt builds everyday meals from ful medames, koshari, and flatbread.",
          "Chakchouka is the North African egg-and-pepper plate related to shakshuka. Use the Morocco and Egypt hubs for pantry spices such as ras el hanout.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the difference between tagine and couscous?",
        a: "A tagine is a slow-cooked stew, often with meat, fruit, or vegetables. Couscous is steamed semolina served with a stew or broth. Many Friday meals include both.",
      },
      {
        q: "Is shakshuka a North African dish?",
        a: "The pepper-and-egg skillet is cooked across North Africa under names such as chakchouka. Algerian chakchouka is the published African version on LadhaQuest.",
      },
    ],
    featuredSlugs: [
      "couscous-morocco",
      "tagine",
      "harira-soup",
      "koshari",
      "ful-medames",
      "chakchouka-algeria",
    ],
    countrySlugs: ["morocco", "egypt", "algeria", "tunisia", "libya", "sudan"],
    relatedPillars: [
      { href: "/moroccan-recipes", label: "Moroccan recipes" },
      { href: "/egyptian-recipes", label: "Egyptian recipes" },
      { href: "/african-breakfast-recipes", label: "African breakfast" },
    ],
    relatedCountries: [
      { href: "/country/morocco", label: "Morocco" },
      { href: "/country/egypt", label: "Egypt" },
      { href: "/country/algeria", label: "Algeria" },
      { href: "/country/tunisia", label: "Tunisia" },
    ],
  },
  {
    path: "/cameroonian-recipes",
    title: "Cameroonian Food: Ndolé, Eru, Poulet DG",
    description:
      "Cameroonian food guide with ndolé, eru, poulet DG, achu, koki, and bobolo — plus pantry notes for cooks abroad.",
    h1: "Cameroonian Food & Recipes: Ndolé, Eru, Achu & Poulet DG",
    keywords:
      "Cameroonian food, Cameroonian recipes, ndole recipe, eru soup, poulet DG, achu soup, koki, bobolo, Cameroon food",
    intro:
      "Cameroonian cooking is one of Africa’s most varied: bitterleaf ndolé, eru with waterleaf, yellow achu soup, bean pudding koki, and celebratory poulet DG. This hub gathers those recipes for home cooks.",
    directAnswer:
      "Start with poulet DG or ndolé. Add eru or achu when you can find the greens, and serve with bobolo, miondo, or plantain. Those plates cover everyday and feast Cameroonian food.",
    sections: [
      {
        heading: "Greens, groundnuts, and feast chicken",
        paragraphs: [
          "Ndolé combines bitterleaf, groundnuts, and crayfish or meat. Eru is a forest-green stew from the southwest. Poulet DG fries plantain with chicken and vegetables for celebrations.",
          "Achu is pounded cocoyam with yellow soup. Koki steams black-eyed pea pudding in leaves. Browse the Cameroon country guide for regional differences.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is Cameroon’s national dish?",
        a: "Ndolé is the dish most often named, though poulet DG and eru are equally common on festive tables. Regions cook differently from the coast to the Grassfields.",
      },
      {
        q: "What can I use instead of bitterleaf?",
        a: "Spinach or kale can stand in for a milder stew, but they will not taste like ndolé. Wash and squeeze bitterleaf well when you can buy it frozen or dried.",
      },
    ],
    featuredSlugs: [
      "ndole-cameroon",
      "eru-cameroon",
      "poulet-dg-cameroon",
      "achu-yellow-soup-cameroon",
      "koki-black-eyed-pea-pudding-cameroon",
      "bobolo-cameroon",
      "mbongo-tchobi-cameroon",
    ],
    countrySlug: "cameroon",
    relatedPillars: [
      { href: "/central-african-recipes", label: "Central African cuisine" },
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/african-ingredients", label: "Ingredient swaps" },
    ],
    relatedCountries: [
      { href: "/country/cameroon", label: "Cameroon food guide" },
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/gabon", label: "Gabon" },
    ],
  },
  {
    path: "/congolese-recipes",
    title: "Congolese Food: Pondu, Kwanga, Moambe Chicken",
    description:
      "Congolese food from DR Congo and the Republic of the Congo — pondu, fufu, kwanga, liboke, moambe chicken, and cassava-leaf stews.",
    h1: "Congolese Food & Recipes: Pondu, Fufu, Kwanga & Moambe",
    keywords:
      "Congolese food, Congolese recipes, pondu, saka-saka, kwanga, chikwanga, fufu DRC, moambe chicken, liboke, cassava leaves",
    intro:
      "Congolese cooking centres on cassava: leaves as pondu or saka-saka, dough as fufu, and fermented bread as kwanga or chikwangue. Moambe chicken and liboke fish packets complete the table.",
    directAnswer:
      "Cook pondu with fufu or kwanga for a classic Congolese meal. Moambe chicken and liboke are the next plates to learn. Palm oil, smoked fish, and cassava cover most pantries.",
    sections: [
      {
        heading: "Two Congos, one cassava kitchen",
        paragraphs: [
          "Kinshasa and Brazzaville share pondu, fufu, and grilled fish, with local names such as chikwangue on the Republic side. Liboke steams fish or chicken in leaves.",
          "Fumbwa is a wild-leaf stew. Use the DR Congo and Republic of the Congo country guides for more plates beyond this starter list.",
        ],
      },
    ],
    faqs: [
      {
        q: "What do Congolese people eat every day?",
        a: "Fufu or kwanga with pondu, beans, or fish is everyday food. Rice and plantain also appear often, especially in cities.",
      },
      {
        q: "What is kwanga?",
        a: "Kwanga (also chikwangue) is fermented cassava dough wrapped and steamed into a dense bread. It is eaten with stews the way fufu is.",
      },
    ],
    featuredSlugs: [
      "pondu-drc",
      "fufu-drc",
      "kwanga-drc",
      "moambe-chicken-drc",
      "liboke-de-poisson-drc",
      "fumbwa-drc",
      "chikwangue-republic-of-the-congo",
      "pondu-na-ngulu-republic-of-the-congo",
    ],
    countrySlugs: ["democratic-republic-of-the-congo", "republic-of-the-congo"],
    relatedPillars: [
      { href: "/central-african-recipes", label: "Central African cuisine" },
      { href: "/cameroonian-recipes", label: "Cameroonian recipes" },
      { href: "/african-staple-foods", label: "Staple foods" },
    ],
    relatedCountries: [
      { href: "/country/democratic-republic-of-the-congo", label: "DR Congo food guide" },
      { href: "/country/republic-of-the-congo", label: "Republic of the Congo" },
    ],
  },
  {
    path: "/malian-recipes",
    title: "Malian Food: Fakoye, Tô, Ataya & Bissap",
    description:
      "Malian food guide with fakoye, tô, peanut stews, ataya tea, bissap, and millet staples from Bamako home kitchens.",
    h1: "Malian Food & Recipes: Fakoye, Tô, Peanut Stews & Tea",
    keywords:
      "Malian food, Malian recipes, Mali cuisine, fakoye, tô, tigadeguena, ataya, bissap, laakh, riz au gras Mali",
    intro:
      "Malian cooking sits in the western Sahel: millet tô, peanut sauces, river fish, and long rounds of ataya tea. Fakoye, a baobab-leaf stew, is one of the dishes with little English-language coverage.",
    directAnswer:
      "Start with a peanut or leaf stew served over rice, then try tô with sauce. Pour bissap with the meal and finish with ataya if you want the full Malian table.",
    sections: [
      {
        heading: "River, millet, and tea culture",
        paragraphs: [
          "Bamako plates often pair rice with sauce arachide or grilled capitaine. Fakoye uses baobab leaves. Laakh and dégué are millet or yoghurt dishes for breakfast and dessert.",
          "Tigadèguèna, the peanut stew, is still a catalog gap. Until that recipe is published, use the Senegalese mafé pages as the closest published peanut-stew method.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the national dish of Mali?",
        a: "Many cooks name tigadèguèna, a peanut stew with rice. Fakoye and tô with sauce are equally central in home kitchens.",
      },
      {
        q: "What is ataya?",
        a: "Ataya is Mali and Senegal’s ritual green tea, poured from a height through three rounds that grow sweeter as the afternoon goes on.",
      },
    ],
    featuredSlugs: [
      "fakoye-mali",
      "ataya-mali",
      "bissap-mali",
      "laakh-mali",
      "maafe-ml",
      "capitaine-brais-mali",
      "degue-mali",
    ],
    countrySlug: "mali",
    relatedPillars: [
      { href: "/sahel-recipes", label: "Sahel cuisine" },
      { href: "/senegalese-recipes", label: "Senegalese recipes" },
      { href: "/african-drinks", label: "African drinks" },
    ],
    relatedCountries: [
      { href: "/country/mali", label: "Mali food guide" },
      { href: "/country/senegal", label: "Senegal" },
      { href: "/country/burkina-faso", label: "Burkina Faso" },
    ],
  },
  {
    path: "/chadian-recipes",
    title: "Chadian Food: Daraba, Boule & Sahel Stews",
    description:
      "Chadian food guide with daraba, boule, okra sauce, grilled brochettes, and Sahel staples from N'Djamena kitchens.",
    h1: "Chadian Food & Recipes: Daraba, Boule & Sahel Staples",
    keywords:
      "Chadian food, Chad recipes, Chad cuisine, daraba, boule sauce gombo, Chadian food, Sahel cuisine, kisra Chad",
    intro:
      "Chadian cooking mixes Sahel millet, okra, dried fish, and grilled meat. Daraba and boule with okra sauce are the home plates to learn first. English recipe pages for Chad are still scarce, which is why this hub exists.",
    directAnswer:
      "Cook boule with okra sauce or try daraba, then add grilled brochettes if you want a market-style plate. Millet, sorghum, and dried fish cover most Chadian pantries.",
    sections: [
      {
        heading: "Boule, leaves, and market grills",
        paragraphs: [
          "La boule is the stiff porridge eaten with sauce. Daraba is a vegetable stew associated with Chadian home cooking. Brochettes and dried-fish dishes fill city grills.",
          "Karkanji, a hibiscus drink, sits beside the meal. Open the Chad country guide for the rest of the published catalog.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is traditional Chadian food?",
        a: "Boule with okra or leaf sauce, daraba, grilled meat, and millet porridge. Northern Chad also shares kisra and Sahel dried-meat traditions.",
      },
      {
        q: "Is Chadian food similar to Sudanese food?",
        a: "Eastern Chad overlaps with Sudanese kisra and stews, while southern and western Chad share more with Cameroon and the Central African Republic.",
      },
    ],
    featuredSlugs: [
      "daraba-chad",
      "boule-sauce-gombo-chad",
      "la-boule-chad",
      "brochettes-de-mouton-chad",
      "kisser-chad",
      "karkanji-chad",
    ],
    countrySlug: "chad",
    relatedPillars: [
      { href: "/sahel-recipes", label: "Sahel cuisine" },
      { href: "/central-african-recipes", label: "Central African cuisine" },
    ],
    relatedCountries: [
      { href: "/country/chad", label: "Chad food guide" },
      { href: "/country/sudan", label: "Sudan" },
      { href: "/country/cameroon", label: "Cameroon" },
    ],
  },
  {
    path: "/burkinabe-recipes",
    title: "Burkinabè Food: Tô, Riz Gras, Babenda",
    description:
      "Burkinabè food from Burkina Faso — tô, riz gras, babenda, zoom-koom, benkida, and Ouaga street chicken.",
    h1: "Burkinabè Food & Recipes: Tô, Riz Gras, Babenda & Street Plates",
    keywords:
      "Burkinabe food, Burkina Faso recipes, tô recipe, riz gras, babenda, zoom-koom, benkida, poulet bicyclette, Burkina cuisine",
    intro:
      "Burkinabè cooking is millet tô, leaf stews, and rice cooked in tomato sauce. Riz gras is the plate visitors remember; tô with sauce is what many families eat daily.",
    directAnswer:
      "Cook tô with a simple sauce or make riz gras for a one-pot meal. Babenda is the leaf stew to try next. Zoom-koom is the millet drink that belongs on the same table.",
    sections: [
      {
        heading: "Daily tô and celebration rice",
        paragraphs: [
          "Tô is the national swallow, usually millet or sorghum. Riz gras (also riz au gras) cooks rice in a tomato-vegetable sauce. Babenda mixes leaves with soumbala.",
          "Poulet bicyclette is the grilled chicken of Ouagadougou streets. Benkida and zoom-koom are the lesser-known staples worth ranking for.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the national dish of Burkina Faso?",
        a: "Tô with sauce is everyday food. Riz gras is the rice dish most visitors meet first in Ouagadougou.",
      },
      {
        q: "What is zoom-koom?",
        a: "Zoom-koom is a lightly fermented millet drink, often flavoured with ginger, mint, or lemon. It is sold cold in markets.",
      },
    ],
    featuredSlugs: [
      "to-burkina-faso",
      "riz-gras-burkina-faso",
      "babenda-burkina-faso",
      "zoom-koom-burkina-faso",
      "benkida-burkina-faso",
      "poulet-bicyclette-burkina-faso",
      "bissap-burkinabé-burkina-faso",
    ],
    countrySlug: "burkina-faso",
    relatedPillars: [
      { href: "/sahel-recipes", label: "Sahel cuisine" },
      { href: "/malian-recipes", label: "Malian recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
    relatedCountries: [
      { href: "/country/burkina-faso", label: "Burkina Faso food guide" },
      { href: "/country/mali", label: "Mali" },
      { href: "/country/ghana", label: "Ghana" },
    ],
  },
  {
    path: "/african-breakfast-recipes",
    title: "African Breakfast Ideas: Uji, Ful, Akara, Mandazi",
    description:
      "African breakfast ideas from across the continent — uji, ful medames, akara, mandazi, koko, kisra, and chakchouka.",
    h1: "African Breakfast Ideas: Porridge, Bean Fritters, Flatbread & Eggs",
    keywords:
      "African breakfast ideas, African breakfast, uji recipe, ful medames, akara breakfast, mandazi, koko porridge, African morning food",
    intro:
      "African breakfasts range from fermented porridge to bean fritters, flatbread, and skillet eggs. This hub collects morning plates from Kenya, Nigeria, Ghana, Egypt, Ethiopia, and the Sahel.",
    directAnswer:
      "Easy African breakfasts include uji, akara with pap, ful medames, mandazi, or leftover stew with bread. Pick one porridge and one savoury plate if you want a full morning table.",
    sections: [
      {
        heading: "Porridge, fritters, and tea breads",
        paragraphs: [
          "Uji and koko are millet or maize porridges. Akara and masa are West African bean and rice fritters. Mandazi and mahamri cover East African tea breads.",
          "North Africa starts the day with ful, eggs, or chakchouka. Ethiopia may serve leftover wot with injera or firfir. Use the meals page for more time-of-day filters.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is a typical African breakfast?",
        a: "There is no single plate. Common breakfasts include porridge, bean fritters, fried dough, ful, or leftovers from dinner with bread or injera.",
      },
      {
        q: "What is uji?",
        a: "Uji is a Kenyan fermented porridge, usually millet or sorghum, served warm for breakfast. It is thinner than ugali.",
      },
    ],
    featuredSlugs: [
      "uji-kenya",
      "ful-medames",
      "akara-nigeria",
      "mandazi-ke",
      "koko-millet-porridge-ghana",
      "masa-nigeria",
      "kisra-sudan",
      "chakchouka-algeria",
    ],
    categoryNeedles: ["Breakfast", "Porridge"],
    relatedPillars: [
      { href: "/meals", label: "Meals by time of day" },
      { href: "/african-street-food", label: "African street food" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
    ],
    relatedCountries: [
      { href: "/country/kenya", label: "Kenya" },
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/egypt", label: "Egypt" },
      { href: "/country/ghana", label: "Ghana" },
    ],
  },
  {
    path: "/african-street-food",
    title: "African Street Food at Home: Suya, Kelewele, Samosa",
    description:
      "African street food at home — suya, kelewele, puff-puff, bunny chow, mandazi, dibi, and grilled snacks from city markets.",
    h1: "African Street Food at Home: Grill Snacks, Fritters & Handheld Meals",
    keywords:
      "African street food, African street food at home, suya recipe, kelewele, puff puff, bunny chow, mandazi, dibi, kilishi",
    intro:
      "African street food is built for the hand: suya spice, fried dough, plantain, bunny chow, and grilled skewers. These recipes bring market snacks into a home kitchen without a stall.",
    directAnswer:
      "Start with suya, kelewele, or puff-puff. Bunny chow and dibi are the handheld meals. Most need a hot pan or grill, a spice mix, and a simple sauce on the side.",
    sections: [
      {
        heading: "Night markets and tea-time snacks",
        paragraphs: [
          "West African stalls sell suya, kelewele, puff-puff, and akara. East Africa fries mandazi. Durban’s bunny chow hollows a loaf for curry. Dakar’s dibi is grilled lamb.",
          "Kilishi is the dried-meat snack of the Sahel. Use the independence-day cookout collection when you want a full grill menu.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the most famous African street food?",
        a: "Suya is the name most people search. Kelewele, puff-puff, bunny chow, and mandazi are close behind depending on the country.",
      },
      {
        q: "Can I make African street food without a charcoal grill?",
        a: "Yes. A hot oven, grill pan, or skillet works for suya, dibi, and most fritters. Dry spices and high heat matter more than the fuel.",
      },
    ],
    featuredSlugs: [
      "suya",
      "kelewele-ghana",
      "puff-puff",
      "bunny-chow",
      "mandazi-ke",
      "akara-nigeria",
      "dibi-senegal",
      "nyama-choma",
    ],
    categoryNeedles: ["Street Food", "Snack"],
    relatedPillars: [
      { href: "/guides/nyama-choma-vs-suya", label: "Nyama choma vs suya" },
      { href: "/collections/independence-day-cookout", label: "Cookout collection" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
    ],
    relatedCountries: [
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/ghana", label: "Ghana" },
      { href: "/country/south-africa", label: "South Africa" },
      { href: "/country/senegal", label: "Senegal" },
    ],
  },
  {
    path: "/african-drinks",
    title: "African Drinks: Bissap, Zobo, Kunu, Karkade",
    description:
      "African drinks to make at home — bissap, zobo, kunu, karkade, zoom-koom, fura da nono, and hibiscus teas from market recipes.",
    h1: "African Drinks & Recipes: Hibiscus, Millet Drinks & Market Coolers",
    keywords:
      "African drinks, bissap recipe, zobo drink, kunu, karkade, hibiscus drink, zoom-koom, fura da nono, folere, African juice recipes",
    intro:
      "African drinks are part of the meal, not an afterthought. Hibiscus coolers, millet drinks, and spiced teas appear from Senegal to Nigeria to Sudan. This hub collects the published recipes.",
    directAnswer:
      "Start with bissap or zobo if you have dried hibiscus. Kunu and zoom-koom are the millet drinks. Karkade is the Sudanese and Egyptian hibiscus tea. Sweeten and spice them to taste.",
    sections: [
      {
        heading: "Hibiscus, millet, and soured milk",
        paragraphs: [
          "Bissap, zobo, foléré, and karkade all start with hibiscus, then diverge with ginger, pineapple, or spices. Kunu zaki is a northern Nigerian millet drink.",
          "Fura da nono mixes millet dumplings with soured milk. Zoom-koom is Burkina Faso’s market cooler. Palm wine remains unpublished while those pages finish editorial review.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is zobo the same as bissap?",
        a: "They are sibling hibiscus drinks. Zobo is the Nigerian name; bissap is common in Senegal, Mali, and much of Francophone West Africa. Spices and sweetness vary by household.",
      },
      {
        q: "What is kunu?",
        a: "Kunu is a northern Nigerian drink, often made from millet (kunu zaki) or tiger nuts (kunu aya). It is served cold and lightly spiced.",
      },
    ],
    featuredSlugs: [
      "bissap-senegal",
      "zobo-drink-nigeria",
      "kunu-zaki-nigeria",
      "karkade-egypt",
      "zoom-koom-burkina-faso",
      "fura-da-nono-niger",
      "folere-cameroon",
      "bissap-mali",
    ],
    categoryNeedles: ["Drink", "Drinks", "Beverage"],
    relatedPillars: [
      { href: "/sahel-recipes", label: "Sahel cuisine" },
      { href: "/west-african-recipes", label: "West African recipes" },
      { href: "/african-ingredients", label: "Ingredient swaps" },
    ],
    relatedCountries: [
      { href: "/country/senegal", label: "Senegal" },
      { href: "/country/nigeria", label: "Nigeria" },
      { href: "/country/egypt", label: "Egypt" },
      { href: "/country/mali", label: "Mali" },
    ],
  },
];
