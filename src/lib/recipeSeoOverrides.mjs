/**
 * SERP title/description overrides for high-impression, low-CTR recipe pages.
 * Source of truth for both the React app and scripts/prerender-seo.mjs.
 *
 * Titles target ≤60 chars; descriptions ≤155 chars (PageMeta / prerender clip as backup).
 * Keep dish overrides definitional ("What is…") so /dish/ does not cannibalize /recipe/.
 */

import { SEO_TITLE_WAVE2_SLUGS, isSeoTitleTreatment } from "./seoTitleExperiment.mjs";

/** @typedef {{ title: string, description: string }} SeoOverride */

/** @type {Record<string, SeoOverride>} */
export const RECIPE_SEO_OVERRIDES = {
  // --- Bing "meta description too short" report, Dec 29 ---
  "biltong-south-africa": {
    title: "Biltong Recipe — South Africa | LadhaQuest",
    description:
      "How to make South African biltong at home: beef silverside cured with vinegar, salt, and toasted coriander, then air-dried 4–7 days. Spice mix and drying tips.",
  },
  "cassava-leaves-uganda": {
    title: "Cassava Leaves Recipe — Uganda | LadhaQuest",
    description:
      "How to cook Ugandan cassava leaves (sombe) safely: pounded leaves boiled uncovered for an hour, drained, then simmered in groundnut sauce. Serves 6, vegan.",
  },
  "slaai-eswatini": {
    title: "Slaai Recipe — Eswatini | LadhaQuest",
    description:
      "How to make slaai, Eswatini's everyday cabbage and carrot relish: steamed with fried onion and tomato, then served beside sishwala. Ready in 25 min, serves 4.",
  },
  "sweet-potatoes-uganda": {
    title: "Mashed Sweet Potatoes (Batata) Recipe — Uganda | LadhaQuest",
    description:
      "How to make Ugandan mashed sweet potatoes (kumala): boiled until tender, mashed smooth, and served with groundnut sauce or beans. Ingredients and easy method.",
  },
  "abula-nigeria": {
    title: "Abula Recipe — Gbegiri, Ewedu and Amala",
    description:
      "How to make Yoruba abula: smooth amala served in one bowl with gbegiri (bean soup) and ewedu (jute leaf soup). Ingredients and method for all three parts.",
  },
  "boerewors-south-africa": {
    title: "Boerewors Recipe — South Africa | LadhaQuest",
    description:
      "How to make South African boerewors: coiled beef and pork sausage with toasted coriander, nutmeg, and vinegar. Mincing, stuffing, and braai grilling steps.",
  },
  "chin-chin-nigeria": {
    title: "Chin Chin Recipe — Nigeria | LadhaQuest",
    description:
      "How to make crunchy Nigerian chin chin: nutmeg and coconut dough rolled thin, cut into small pieces, and deep-fried until golden. Ingredients and easy steps.",
  },
  "egyptian-tarb": {
    title: "Tarb Recipe — Egyptian Food in Caul Fat",
    description:
      "What is Egyptian tarb (طرب)? Spiced minced meat roasted in caul fat — ingredients, oven method, and how Cairo cooks serve it.",
  },
  "feseekh-egypt": {
    title: "Feseekh Recipe — Egyptian Fermented Fish",
    description:
      "Traditional Egyptian feseekh (فسيخ): salted fermented mullet for Sham El-Nessim. Method, safety notes, and how to serve it.",
  },
  injera: {
    title: "Injera Recipe — How to Make Ethiopian Bread",
    description:
      "How to make injera at home: teff batter, fermentation time, and cooking soft spongy Ethiopian flatbread step by step.",
  },
  "jollof-rice-liberian": {
    title: "Liberian Jollof Rice Recipe (Easy One-Pot)",
    description:
      "Authentic Liberian jollof: tomato-rich one-pot rice distinct from Nigerian and Ghanaian styles. Steps included.",
  },
  "isijingi-south-africa": {
    title: "Isijingi Recipe — Zulu Pumpkin Porridge",
    description:
      "How to make South African isijingi: pumpkin or butternut cooked with maize meal. Sweet-savory Zulu porridge, step by step.",
  },
  pilau: {
    title: "Tanzanian Beef Pilau Recipe — Spiced Rice",
    description:
      "How to cook Tanzanian pilau: fragrant spiced rice with meat, pilau masala, and Swahili coastal seasoning. Step-by-step method.",
  },
  "pilau-kenya": {
    title: "Kenyan Pilau Recipe — Spiced Rice",
    description:
      "Authentic Kenyan pilau: aromatic rice with beef or chicken and pilau masala. Coast-style method, ingredients, and tips.",
  },
  "pilau-tanzania": {
    title: "Tanzanian Pilau Recipe — Festive Rice",
    description:
      "Tanzanian beef pilau recipe: rich pilau masala, tender meat, and fragrant rice for Friday lunch or celebrations.",
  },
  "alicha-eritrea": {
    title: "Alicha Recipe — Eritrean Mild Stew",
    description:
      "How to make Eritrean alicha: mild turmeric stew with meat or vegetables. Ingredients, simmer method, and injera pairing.",
  },
  "aseeda-sudan": {
    title: "Aseeda Recipe — Sudanese Sorghum Porridge",
    description:
      "Sudanese aseeda (asida) for mullah stew: smooth sorghum porridge method, ingredients, and serving tips.",
  },
  "tente-zambia": {
    title: "Tente Mushroom Recipe — Zambian Wild Fungi",
    description:
      "How to cook Zambian tente mushrooms (not camping tents): ingredients, method, and traditional relish tips.",
  },
  "matangara-namibia": {
    title: "Matangara Recipe — Namibian Dish | LadhaQuest",
    description:
      "Cook Namibian matangara step by step: traditional ingredients, method, and what this Southern African dish tastes like.",
  },
  "derere-zimbabwe": {
    title: "Derere (Okra) Recipe — Zimbabwe | LadhaQuest",
    description:
      "Zimbabwean derere (okra) stew recipe: how to cook soft derere with traditional seasonings, sadza pairing tips included.",
  },
  "fruta-pão-assada-sao-tome-and-principe": {
    title: "Fruta Pão Assada (Breadfruit) Recipe",
    description:
      "São Tomé fruta pão assada — roasted breadfruit the Santomean way. Ingredients, oven method, and how to serve it.",
  },
  "fruta-pao-assada-sao-tome-and-principe": {
    title: "Fruta Pão Assada (Breadfruit) Recipe",
    description:
      "São Tomé fruta pão assada — roasted breadfruit the Santomean way. Ingredients, oven method, and how to serve it.",
  },
  "urojo-tanzania": {
    title: "Urojo (Zanzibar Mix) Soup Recipe | LadhaQuest",
    description:
      "Tanzanian urojo (Zanzibar mix) soup: tangy potato-based street soup with bhajias, toppings, and authentic seasoning.",
  },
  "mosutlhane-botswana": {
    title: "Mosutlhane Recipe — Botswana Dish in English",
    description:
      "What is mosutlhane in English? Botswanan traditional dish — ingredients, cooking method, and serving ideas.",
  },
  "nhedzi-zimbabwe": {
    title: "Nhedzi Mushroom Soup Recipe | LadhaQuest",
    description:
      "Zimbabwean nhedzi wild mushroom soup recipe — earthy, traditional, with ingredients, steps, and sadza pairing tips.",
  },
  "karkade-sudani-sudan": {
    title: "Sudanese Karkade (Hibiscus Tea) | LadhaQuest",
    description:
      "How to brew Sudanese karkade: refreshing hibiscus tea with ginger and spices. Hot or iced, step-by-step method.",
  },
  "mofo-anana-madagascar": {
    title: "Mofo Anana Recipe — Madagascar | LadhaQuest",
    description:
      "Malagasy mofo anana (greens fritters): crispy fried dough with leafy greens. Ingredients, frying tips, and serving ideas.",
  },
  "lumanda-zambia": {
    title: "Lumanda Recipe — Zambian Greens | LadhaQuest",
    description:
      "How to cook Zambian lumanda greens: traditional preparation, ingredients, and what lumanda is called in English.",
  },
  // High-impression winner — lift CTR further (Week 1 bonus).
  "katapa-zambia": {
    title: "Katapa Recipe — Zambian Cassava Leaves",
    description:
      "How to cook katapa (Zambian cassava leaves with groundnuts). Ingredients, cook time, and nshima pairing.",
  },
  // Week 2 page-2 push targets.
  "gurasa-sudan": {
    title: "Gurasa Recipe — Soft Sudanese Flatbread",
    description:
      "How to make Sudanese gurasa flatbread: batter, pan method, and how it differs from injera.",
  },
  "burukutu-nigeria": {
    title: "Burukutu (Brukutu) Recipe — Nigerian Drink",
    description:
      "What is burukutu / brukutu? Traditional Nigerian fermented sorghum drink — how it’s made and how it tastes.",
  },
  "banku-and-tilapia-ghana": {
    title: "Banku and Tilapia Recipe — Ghana | LadhaQuest",
    description:
      "Ghanaian banku with grilled tilapia and pepper sauce. Dough method, fish tips, and how to serve this classic meal.",
  },
  "dombolo-steamed-south-africa": {
    title: "Dombolo Recipe — South African Steamed Dumplings",
    description:
      "Fluffy South African dombolo steamed over stew: dough ingredients, steam time, and what to serve underneath.",
  },
  "feuilles-de-manioc-gabon-gabon": {
    title: "Feuilles de Manioc Recipe — Gabon | LadhaQuest",
    description:
      "Gabonese feuilles de manioc (cassava leaf stew): how to cook feuille de manioc safely with traditional seasoning.",
  },
  // Week 3–4 winners + satellites (CTR / cluster titles).
  "bonbon-coco-madagascar": {
    title: "Bonbon Coco Recipe — Madagascar | LadhaQuest",
    description:
      "Malagasy bonbon coco coconut sweets: grated coconut, sugar, and vanilla. Easy method, storage tips, and snack ideas.",
  },
  "mahamri-kenya": {
    title: "Mahamri Recipe — Kenyan Cardamom Fried Bread",
    description:
      "How to make Kenyan mahamri for tea: soft cardamom dough, frying tips, and how it differs from mandazi.",
  },
  "chiponde-malawi": {
    title: "Chiponde Recipe — Malawi | LadhaQuest",
    description:
      "Malawian chiponde recipe on LadhaQuest: ingredients, method, and how it fits Southern African relish cooking.",
  },
  // Liberian / Cape Verde / São Tomé (+ Seychelles) long-tails.
  "djagacida-cape-verde": {
    title: "Djagacida Recipe — Cape Verde | LadhaQuest",
    description:
      "Cape Verdean djagacida: traditional island rice dish with beans and savory seasoning. Ingredients and method.",
  },
  cachupa: {
    title: "Cachupa Recipe — Cape Verde Stew | LadhaQuest",
    description:
      "How to make Cape Verdean cachupa: slow-cooked corn, beans, and meat or fish. The national comfort stew of Cabo Verde.",
  },
  "frango-à-cabidela-santomense-sao-tome-and-principe": {
    title: "Frango à Cabidela — São Tomé Recipe",
    description:
      "Santomean frango à cabidela: chicken cooked in a rich blood-sauce tradition. Ingredients, method, and serving tips.",
  },
  "frango-a-cabidela-santomense-sao-tome-and-principe": {
    title: "Frango à Cabidela — São Tomé Recipe",
    description:
      "Santomean frango à cabidela: chicken cooked in a rich blood-sauce tradition. Ingredients, method, and serving tips.",
  },
  "bourgeois-grillé-seychelles": {
    title: "Bourgeois Grillé — Seychelles Fish Recipe",
    description:
      "Seychellois bourgeois grillé: grilled red snapper (bourgeois) with Creole seasoning. Island fish recipe step by step.",
  },
  "bourgeois-grille-seychelles": {
    title: "Bourgeois Grillé — Seychelles Fish Recipe",
    description:
      "Seychellois bourgeois grillé: grilled red snapper (bourgeois) with Creole seasoning. Island fish recipe step by step.",
  },
  // Striking-distance CTR wave (GSC pos 4–12 / page-two).
  "mhandire-zimbabwe": {
    title: "Mhandire Recipe — Zimbabwe | LadhaQuest",
    description:
      "What is mhandire? Zimbabwean dish with ingredients, cooking method, and how it is served with sadza.",
  },
  "kaiings-south-africa": {
    title: "Kaiings Recipe — South African Crackling | LadhaQuest",
    description:
      "South African kaiings (pork crackling): how to render and crisp kaiings, seasoning tips, and serving ideas.",
  },
  "banku-okro-stew-ghana": {
    title: "Banku and Okro Stew Recipe — Ghana",
    description:
      "Ghanaian banku with okro stew: fermented corn-cassava dumplings plus slimy okra sauce. Full method and tips.",
  },
  "pepe-soup-nigeria": {
    title: "Pepe Soup Recipe — Nigerian Pepper Soup | LadhaQuest",
    description:
      "Nigerian pepe (pepper) soup: spicy aromatic broth with meat or fish. Ingredients, spice mix, and method.",
  },
  "prego-no-pão-mozambique": {
    title: "Prego no Pão Recipe — Mozambican Steak Roll",
    description:
      "Mozambique prego no pão: garlicky steak in a soft roll. Marinade, sauce, and assembly for the classic Maputo sandwich.",
  },
  "koba-akondro-madagascar": {
    title: "Koba Akondro Recipe — Madagascar | LadhaQuest",
    description:
      "Malagasy koba akondro: banana peanut steamed cake. Ingredients, wrapping method, and snack serving tips.",
  },
  "classic-beef-hawawshi": {
    title: "Hawawshi Recipe — Egyptian Meat Pie | LadhaQuest",
    description:
      "Egyptian hawawshi: spiced beef in baladi bread. Filling, bake or grill method, and Cairo street-food tips.",
  },
  "bonongwe-malawi": {
    title: "Bonongwe Recipe — Malawian Amaranth Greens",
    description:
      "How to cook Malawian bonongwe (amaranth greens): ingredients, quick sauté method, and nsima pairing.",
  },
  // Wave-2 SERP title cohort (50/50 holdout via seoTitleExperiment.mjs).
  "egusi-soup-nigeria": {
    title: "Egusi Soup Recipe — Nigerian Melon Seed Soup",
    description:
      "How to make Nigerian egusi soup: ground melon seeds, leafy greens, and stock. Ingredients, method, and swallow pairings.",
  },
  "jollof-rice-nigeria": {
    title: "Nigerian Jollof Rice Recipe (Party Style)",
    description:
      "Authentic Nigerian jollof rice: smoky party rice with tomato-pepper base. Step-by-step method, tips, and serving ideas.",
  },
  "bobotie-south-africa": {
    title: "Bobotie Recipe — South African Baked Mince",
    description:
      "Classic South African bobotie: spiced mince baked with egg custard. Ingredients, oven method, and chutney sides.",
  },
  "doro-wat-ethiopia": {
    title: "Doro Wat Recipe — Ethiopian Chicken Stew",
    description:
      "How to cook Ethiopian doro wat: berbere chicken stew with eggs. Slow simmer method and injera serving tips.",
  },
  thieboudienne: {
    title: "Thieboudienne Recipe — Senegalese Fish & Rice",
    description:
      "Senegalese thieboudienne (ceebu jen): broken rice with fish and vegetables. National dish method step by step.",
  },
  "waakye-ghana": {
    title: "Waakye Recipe — Ghanaian Rice & Beans",
    description:
      "How to make Ghanaian waakye: rice and beans cooked with sorghum leaves. Street-food toppings and tips.",
  },
  "akara-nigeria": {
    title: "Akara Recipe — Nigerian Bean Fritters",
    description:
      "Crispy Nigerian akara (bean cakes): peeled black-eyed peas, peppers, and deep-fry method. Breakfast classic.",
  },
  "banga-soup-nigeria": {
    title: "Banga Soup Recipe — Nigerian Palm Nut Soup",
    description:
      "Nigerian banga (palm nut) soup: how to cook the Delta classic with spices, fish or meat, and starch sides.",
  },
  "pepper-soup-nigeria": {
    title: "Nigerian Pepper Soup Recipe (Spicy Broth)",
    description:
      "How to make Nigerian pepper soup: aromatic spicy broth with meat or fish. Ingredients, spice blend, and tips.",
  },
  "fufu-drc": {
    title: "How to Make Fufu (DRC) — Congolese Cassava",
    description:
      "DRC fufu ingredients: cassava flour (or cassava and maize flour) and water. How to stir Congolese fufu smooth and serve it with pondu or fish stews.",
  },
  "attieke-ci": {
    title: "Attiéké Recipe — Ivorian Cassava Couscous",
    description:
      "How to prepare Ivorian attiéké: fermented cassava couscous with grilled fish. Serving ideas and diaspora tips.",
  },
  "moi-moi-nigeria": {
    title: "Moi Moi Recipe — Nigerian Steamed Bean Pudding",
    description:
      "Nigerian moi moi (moin moin): steamed bean pudding with peppers and spices. Wrap method and serving ideas.",
  },

  // --- Bing AI #1 cited page + GSC Generative AI CTR winners (Dec 2026) ---
  "chakery-senegal": {
    title: "Chakery (Degue) Recipe — Senegalese Dessert",
    description:
      "How to make Senegalese chakery (degue/thiakry): millet couscous in sweet cream with vanilla and raisins. Steps, tips, and chill time.",
  },
  "mielie-bread-south-africa": {
    title: "Mielie Bread Recipe — South African Mealie Loaf",
    description:
      "How to bake South African mielie (mealie) bread with sweetcorn. Moist braai-side loaf method, ingredients, and serving ideas.",
  },
  "to-burkina-faso": {
    title: "How to Make Tô — Burkina Faso Millet Swallow",
    description:
      "What tô (to) is in Burkina Faso: firm millet or sorghum swallow with sauce. Ingredients, stirring method, and how to eat it.",
  },
  "braai-south-africa": {
    title: "What Is a Braai? South African Grill Guide",
    description:
      "Braai explained: South Africa’s wood-fire cookout culture, typical meats and sides, and how a braai differs from a plain barbecue.",
  },
  "prego-no-pao-mozambique": {
    title: "Prego no Pão Recipe — Mozambican Steak Roll",
    description:
      "Mozambique prego no pão: garlicky steak in a soft roll. Marinade, sauce, and assembly for the classic Maputo sandwich.",
  },
  "hoenderpastei-south-africa": {
    title: "Hoenderpastei Recipe — South African Chicken Pie",
    description:
      "Afrikaans hoenderpastei (chicken pie): creamy filling and pastry. Ingredients, bake method, and make-ahead tips.",
  },
  "bananes-au-four-gabon": {
    title: "Bananes au Four Recipe — Gabon Baked Bananas",
    description:
      "Gabonese bananes au four: oven-baked bananas or plantains. Simple dessert method and what to serve with them.",
  },
  "ziri-zouna": {
    title: "Ziri Zouna Recipe — Algerian Spring Lamb Stew",
    description:
      "Kabyle ziri zouna: lamb with artichokes and fava beans. Spring stew ingredients, simmer method, and bread pairing.",
  },
  boulou: {
    title: "Boulou Recipe — Tunisian Jewish Sweet Bread",
    description:
      "Boulou is a Tunisian Jewish sweet loaf with raisins, almonds, orange zest and fennel seed. See the ingredients, baking time and when families serve it.",
  },

  // --- Bing Webmaster long-tail pack (impressions, 0% CTR; Dec 2026) ---
  "baasto-somalia": {
    title: "Somali Baasto Recipe — Pasta with Sauce",
    description:
      "Somali baasto food: pasta in spiced tomato-meat sauce. How to make it at home with ingredients, method, and serving tips.",
  },
  "ranonpango-madagascar": {
    title: "Ranon'ampango Drink Recipe — Madagascar",
    description:
      "What ranon'ampango (ranonpango) is: Malagasy burnt-rice water drink. How to brew the traditional toasted-rice tea.",
  },
  "poulet-bicyclette-burkina-faso": {
    title: "Poulet Bicyclette (Bicycle Chicken) — Burkina",
    description:
      "Burkina Faso poulet bicyclette (byciclette / bicycle chicken): grilled free-range chicken. Seasoning, method, and sides.",
  },
  "sopa-de-pescado-bata-equatorial-guinea": {
    title: "Sopa de Pescado Recipe — Equatorial Guinea",
    description:
      "Equatorial Guinean sopa de pescado (Bata-style fish soup): coastal broth with fish, peppers, and local seasonings.",
  },
  "fah-fah-djibouti": {
    title: "Fah Fah Recipe — Djibouti Goat Stew",
    description:
      "How to cook Djiboutian fah fah: slow goat or mutton stew with spices. Ingredients, simmer method, and rice pairing.",
  },
  "fah-fah-bil-riz-djibouti": {
    title: "Fah Fah bil Riz — Djibouti Stew with Rice",
    description:
      "Djibouti fah fah bil riz: aromatic meat stew served over rice. Step-by-step ingredients and cooking times.",
  },
  sfinz: {
    title: "Sfinz Recipe — Libyan Fried Dough Breakfast",
    description:
      "How to make sfinz, Libya's fried breakfast dough: a soft yeasted dough stretched thin by hand, fried until crisp, then served with honey or an egg. Serves 8.",
  },
  "eba-nigeria": {
    title: "Eba Recipe — Nigerian Garri Swallow",
    description:
      "How to make Nigerian eba from garri: smooth cassava swallow for egusi, okra, or pepper soup. Texture tips included.",
  },
  "mullah-roab-sudan": {
    title: "Mullah Roab Recipe — Sudanese Yogurt Stew",
    description:
      "Sudanese mullah roab (robe): yogurt-based stew for asida. Ingredients, simmer method, and serving with sorghum porridge.",
  },
  "areesh-cheese-with-nigella": {
    title: "Areesh Cheese Recipe — Nigella Breakfast",
    description:
      "Egyptian gebna areesh with nigella seeds: soft fresh cheese breakfast. How to serve areesh with oil, herbs, and bread.",
  },
  "kalembula-zambia": {
    title: "Kalembula Recipe — Zambian Sweet Potato Leaves",
    description:
      "What kalembula is in English: Zambian sweet-potato-leaf relish. How to cook it with groundnuts and serve with nshima.",
  },
  "chakchouka-algeria": {
    title: "Chakchouka Recipe — Algerian Egg Pepper Stew",
    description:
      "Algerian chakchouka (shakshuka / chakcouta): peppers, tomatoes, and eggs. Step-by-step North African breakfast method.",
  },
  "gateau-piment-mauritius": {
    title: "Gateau Piment Recipe — Mauritian Chili Cakes",
    description:
      "Mauritian gateau piment: crispy split-pea fritters with chili. Main ingredients, frying method, and tea-time tips.",
  },
  "fouti-guinea": {
    title: "Fouti Recipe — Guinean Cassava Leaf Dish",
    description:
      "Guinean fouti: cassava-leaf preparation with local seasonings. Ingredients (ingredientes), method, and what to serve with it.",
  },
  "ademe-soup-togo": {
    title: "Ademe Soup Recipe — Togolese Jute Leaves",
    description:
      "How to make Togolese adémè soup (ademe déssi / crincrin): slimy jute-leaf sauce with smoked fish, crab, and palm oil.",
  },
  "ad-m-soup-togo": {
    title: "Ademe Soup Recipe — Togolese Jute Leaves",
    description:
      "How to make Togolese adémè soup (ademe déssi / crincrin): slimy jute-leaf sauce with smoked fish, crab, and palm oil.",
  },

  // --- GSC Dec 2026: high impressions, 0% CTR (pos ~5–12) ---
  "muboora-zimbabwe": {
    title: "Muboora Recipe — Zimbabwe Pumpkin Leaves",
    description:
      "How to cook Zimbabwean muboora (pumpkin leaves): ingredients, simmer method, and what to serve with sadza.",
  },
  "ablo-togo": {
    title: "Ablo Recipe — Togolese Steamed Rice Cake",
    description:
      "How to make Togolese ablo: soft steamed fermented rice cakes. Ingredients, steaming tips, and sauce pairings.",
  },
  "briani-mauricien-mauritius": {
    title: "Briani Recipe — Mauritian Biryani Rice",
    description:
      "Mauritian briani (biryani): fragrant spiced rice with meat. Main ingredients, layering method, and serving tips.",
  },
  "pepesup-equatorial-guinea": {
    title: "Pepesup Recipe — Equatorial Guinea Pepper Soup",
    description:
      "How to make pepesup (Equatorial Guinean pepper soup): spicy broth with fish or meat, ingredients, and method.",
  },
  "moul-south-sudan": {
    title: "Moul Recipe — South Sudanese Fermented Milk",
    description:
      "What is moul? South Sudanese fermented milk — how to culture fresh milk, ferment 24–48 hours, and serve it cool.",
  },
  "thiebou-yapp-senegal": {
    title: "Thiebou Yapp Recipe — Senegalese Meat Jollof",
    description:
      "How to cook thiebou yapp (Senegalese meat jollof): broken rice with meat and vegetables. Step-by-step method.",
  },
  "impwa-zambia": {
    title: "Impwa Recipe — Zambian Eggplant Relish",
    description:
      "Zambian impwa (African eggplant) relish: how to cook it with tomatoes and oil, plus nshima pairing tips.",
  },
  mbesses: {
    title: "Mbesses Recipe — Algerian Semolina Cake",
    description:
      "How to make Algerian mbesses (mtekba): semolina rubbed with butter, pressed into diamonds, browned on a griddle and served with orange blossom honey. Serves 8.",
  },
  "fufu-ghana": {
    title: "Ghanaian Fufu Recipe — Cassava Swallow",
    description:
      "How to make Ghanaian fufu: pounded or dough-style cassava swallow for light soup and palm-nut stews.",
  },
  "zambezi-bream-namibia": {
    title: "Zambezi Bream Recipe — Namibian Grilled Fish",
    description:
      "How to cook Zambezi bream the Namibian way: grilled river fish with simple seasoning and sides.",
  },
  "fakoye-mali": {
    title: "Fakoye Recipe — Malian Baobab Leaf Stew",
    description:
      "Malian fakoye: baobab-leaf stew with meat or fish. Ingredients, simmer method, and what to serve with tô.",
  },
  "kwanga-drc": {
    title: "Kwanga Recipe — Congolese Cassava Bread",
    description:
      "How to make kwanga (chikwanga): fermented cassava bread wrapped and steamed in leaves. DRC method and tips.",
  },
  "kaak-warka": {
    title: "Kaak Warka Recipe — Tunisian Almond Ring Cookies",
    description:
      "Tunisian kaak warka (kaak warqa): thin pastry rings filled with rose-scented almond paste, about 250 kcal for two. Ingredients, shaping and baking method.",
  },
  zlabia: {
    title: "Zlabia Recipe — North African Syrup Fritters",
    description:
      "How to make zlabia (zlabiya), the Algerian and Tunisian syrup fritter: a fermented saffron batter piped in spirals, fried crisp, then dipped in honey syrup.",
  },
  "karkade-egypt": {
    title: "Karkade Recipe — Egyptian Hibiscus Tea",
    description:
      "Egyptian karkade (hibiscus tea): hot or iced. How to brew dried hibiscus, sweeten, and serve.",
  },
  "cacana-com-amendoim-mozambique": {
    title: "Cacana Recipe — Mozambican Pumpkin Leaves",
    description:
      "Mozambican cacana com amendoim: pumpkin leaves in peanut sauce. Ingredients, simmer method, and sides.",
  },
  "koko-millet-porridge-ghana": {
    title: "Koko Recipe — Ghanaian Millet Porridge",
    description:
      "Ghanaian koko millet porridge breakfast: fermented porridge ingredients, cook time, and street-style tips.",
  },
  "inyama-yenkhukhu-eswatini": {
    title: "Inyama Yenkhukhu Recipe — Eswatini Chicken",
    description:
      "Eswatini inyama yenkhukhu (chicken): traditional seasoning and stew method for a Southern African table.",
  },
  "tchep-bou-dien": {
    title: "Tchep Bou Dien Recipe — Senegalese Fish Rice",
    description:
      "Tchep / thieboudienne (ceebu jën): Senegalese fish and broken rice. Ingredients, vegetable bed method, and tips.",
  },
  "cassava-leaf-stew-sierra-leone": {
    title: "Cassava Leaf Stew Recipe — Sierra Leone",
    description:
      "Sierra Leonean cassava leaf stew (plasas): ground leaves with peanut or palm oil. Method and side ideas.",
  },

  // --- SiteOne crawl Dec 12: thin meta + unique winners ---
  "abacha-african-salad-nigeria": {
    title: "Abacha Recipe — Nigerian African Salad",
    description:
      "How to make Nigerian abacha (African salad): dried cassava, ugba, palm oil, and garden egg. No-cook method and tips.",
  },
  "chikanda-zambia": {
    title: "Chikanda Recipe — Zambian Orchid Tuber Cake",
    description:
      "Zambian chikanda (African polony): orchid tubers steamed into a firm cake. Ingredients, method, and serving ideas.",
  },
  "injera-doro-wat": {
    title: "Injera with Doro Wat Recipe — Ethiopia",
    description:
      "Ethiopian injera with doro wat: berbere chicken stew on spongy teff flatbread. How to plate and eat the classic combo.",
  },
  "kitfo-ethiopia": {
    title: "Kitfo Recipe — Ethiopian Gurage Steak Tartare",
    description:
      "How to make Ethiopian kitfo (ክትፎ): minced beef with mitmita and niter kibbeh. Serving with injera and ayib.",
  },
  "palava-sauce-liberia": {
    title: "Palava Sauce Recipe — Liberian Leafy Stew",
    description:
      "Liberian palava sauce: leafy greens stew with palm oil and meat or fish. Ingredients, simmer method, and rice pairing.",
  },
  "nyembwe-chicken-gabon": {
    title: "Nyembwe Chicken Recipe — Gabonese Palm Cream",
    description:
      "Gabon’s poulet nyembwe: chicken in rich palm-cream sauce. Ingredients, cook time, and what to serve alongside.",
  },
  "mbatata-sweet-potato-cookies-malawi": {
    title: "Mbatata Recipe — Malawian Sweet Potato Cookies",
    description:
      "How to bake Malawian mbatata cookies: sweet potato dough for tea time. Ingredients, bake method, and storage tips.",
  },
  "palm-butter-soup-liberia-liberia": {
    title: "Palm Butter Soup Recipe — Liberian Gbanga",
    description:
      "Liberian palm butter soup (gbanga): rich palm-fruit stew with meat or fish. Step-by-step method and rice pairing.",
  },
  "check-rice-liberia": {
    title: "Check Rice Recipe — Liberian Greens Rice",
    description:
      "Liberian check rice: rice cooked with greens and palm oil. Ingredients, one-pot method, and everyday serving tips.",
  },
  "pweza-wa-nazi-octopus-zanzibar": {
    title: "Pweza wa Nazi Recipe — Zanzibar Octopus",
    description:
      "Zanzibar pweza wa nazi: octopus simmered in coconut sauce. Coastal Swahili method, spices, and rice pairing.",
  },
  "boisson-gingembre-gabon": {
    title: "Boisson Gingembre Recipe — Gabonese Ginger Drink",
    description:
      "Gabonese ginger drink (boisson gingembre): spicy fresh ginger refreshment. How to brew, sweeten, and chill.",
  },
  "githeri-kenya": {
    title: "Githeri Recipe — Kenyan Beans and Maize",
    description:
      "How to cook Kenyan githeri: maize and beans one-pot stew. Ingredients, simmer method, and everyday sides.",
  },
  "ifisashi-zambia": {
    title: "Ifisashi Recipe — Zambian Greens in Peanut Sauce",
    description:
      "Zambian ifisashi: leafy greens simmered in groundnut sauce, about 8 g protein per serving. Vegan relish method and how to serve it with nshima.",
  },
  "kajaik-sudani-sudan": {
    title: "Kajaik Recipe — Sudanese Dried Nile Fish Stew",
    description:
      "Sudanese kajaik (كاجيك): dried Nile-fish stew with onion and tomato. How to rehydrate the fish, season the stew, and serve it with asida or kissra.",
  },
  "kittley-torborgee-liberia": {
    title: "Kittley Torborgee Recipe | Liberian Bitter Eggplant Stew",
    description:
      "How to make Liberian kittley torborgee: small bitter eggplants, beef and smoked fish in red palm oil, finished with soda. Ingredients and full method.",
  },
  "romazava-madagascar": {
    title: "Romazava Recipe — Malagasy Greens Broth",
    description:
      "Malagasy romazava: light meat-and-greens broth. Ingredients, simmer method, and classic rice pairing.",
  },
  "salatat-aswad-sudan": {
    title: "Salatat Aswad Recipe — Sudanese Eggplant Salad",
    description:
      "Sudanese salatat aswad (سلطة أسود): smoky mashed eggplant salad. Ingredients, char method, and mezze tips.",
  },
  "bamiya-bil-lahma-sudani-sudan": {
    title: "Bamiya bil-Lahma Recipe — Sudanese Okra Stew",
    description:
      "Sudanese bamiya with beef: okra tomato stew. Ingredients, simmer method, and what to serve with asida.",
  },
  "country-chop-liberia": {
    title: "Country Chop Recipe — Liberian Palm-Oil Rice",
    description:
      "Liberian country chop: one-pot palm-oil rice with vegetables and meat. Everyday method and seasoning tips.",
  },
  "odika-sauce-gabon": {
    title: "Odika Sauce Recipe — Gabonese Wild Mango Seed",
    description:
      "Gabonese odika sauce from wild mango seeds: thick, nutty stew base. How to cook and serve with staples.",
  },
  "shorbat-adas-sudani-sudan": {
    title: "Shorbat Adas Recipe — Sudanese Lentil Soup",
    description:
      "Sudanese shorbat adas: cumin red-lentil soup. Ingredients, blend-or-chunky method, and lemon finish.",
  },
  "firfir-ethiopia": {
    title: "Firfir Recipe — Ethiopian Injera in Berbere Sauce",
    description:
      "How to make Ethiopian firfir (fitfit): torn injera simmered in berbere and spiced butter sauce, with or without meat. Quick breakfast method and tips.",
  },
  "atanga-et-manioc-gabon": {
    title: "Atanga et Manioc Recipe — Gabon Safou Plum",
    description:
      "Gabonese atanga (safou) with cassava: how to soften the plum and serve with boiled manioc.",
  },
  "ayamase-ofada-green-stew-nigeria": {
    title: "Ayamase Recipe — Nigerian Ofada Green Stew",
    description:
      "Nigerian ayamase (ofada stew): green pepper sauce for ofada rice. Ingredients, blend method, and heat tips.",
  },
  "biriyani-ya-pwani-kenya-coast": {
    title: "Biriyani ya Pwani Recipe — Kenyan Coastal Rice",
    description:
      "Kenyan coastal biryani (biriyani ya pwani): festive spiced rice with meat. Layering method and serving tips.",
  },
  "nshima-kapenta-zambia-zimbabwe": {
    title: "Nshima with Kapenta Recipe — Zambia",
    description:
      "Zambian nshima with kapenta: maize porridge plus dried small fish relish. How to cook both components.",
  },
  "akara-beans-fritters-west-africa": {
    title: "Akara Fritters Recipe — West African Bean Cakes",
    description:
      "West African akara: deep-fried black-eyed pea fritters. Batter tips, frying method, and pap pairing.",
  },
  "lasary-voatabia-madagascar": {
    title: "Lasary Voatabia Recipe — Malagasy Tomato Relish",
    description:
      "Malagasy lasary voatabia: sharp tomato salad relish. Ingredients, quick method, and what it accompanies.",
  },
  "mkhuto-malawi": {
    title: "Mkhuto Recipe — Malawian Bean Pumpkin Leaves",
    description:
      "Malawian mkhuto (mkhwani): beans with pumpkin leaves. Ingredients, simmer method, and nsima pairing.",
  },
  "torborgee-liberia": {
    title: "Torborgee Recipe | Liberian Cassava-Leaf Stew",
    description:
      "How to make Liberian torborgee with cassava leaves, beef and palm oil, and when to stir in the soda. Ingredients, cooking times and what to serve with it.",
  },
  "ingoho-luhya-chicken-kenya": {
    title: "Ingoho Recipe — Luhya Village Chicken Kenya",
    description:
      "How to cook Luhya ingoho: Kenyan free-range village chicken simmered with onion, tomato, and a splash of cream. Ingredients, method, and ugali pairing.",
  },
  "ravitoto-sy-henakisoa-madagascar": {
    title: "Ravitoto sy Henakisoa Recipe — Madagascar",
    description:
      "Malagasy ravitoto with pork: cassava leaves and henakisoa. Rustic simmer method and rice pairing.",
  },
  "fufu-and-soup-liberian-liberia": {
    title: "Liberian Fufu and Soup Recipe",
    description:
      "Liberian fufu with pepper soup: cassava swallow plus spicy broth. Dough tips and classic soup pairings.",
  },
  "sambos-madagascar": {
    title: "Sambos Recipe — Malagasy Meat Samosas",
    description:
      "Malagasy sambos: crisp triangular meat pastries. Filling, fold method, and frying tips for parties.",
  },
  "aprapransa-ghana": {
    title: "Aprapransa Recipe — Ga Palm-Nut Toasties",
    description:
      "Ghanaian aprapransa: Ga heritage dish with palm nut and toasted corn. Smoky method and serving tips.",
  },
  "fatta-sudaniyya-sudan": {
    title: "Fatta Sudaniyya Recipe — Sudanese Lamb Bread",
    description:
      "Sudanese fatta: layered bread, lamb, and yogurt. Assembly method and feast-day serving ideas.",
  },
  "umm-ali-sudani-sudan": {
    title: "Umm Ali Sudani Recipe — Sudanese Bread Pudding",
    description:
      "Sudanese umm ali: peanut-scented milk bread pudding. Bake method, toppings, and how it differs from Egyptian.",
  },
  suya: {
    title: "Suya Recipe — Nigerian Spiced Beef Skewers",
    description:
      "How to make Nigerian suya: yaji-spiced beef skewers, grill method, and onion-tomato sides for street-food flavour at home.",
  },
  bobotie: {
    title: "Bobotie Recipe — South African Baked Mince",
    description:
      "Classic South African bobotie: spiced mince baked with egg custard. Ingredients, oven method, and chutney sides.",
  },
  "ugali-tanzania": {
    title: "Ugali Recipe — East African Maize Porridge",
    description:
      "How to make ugali: firm East African maize porridge for scooping greens, stew, or grilled fish. Step-by-step method.",
  },
  "pounded-yam-nigeria": {
    title: "Pounded Yam Recipe — Nigerian Iyan Swallow",
    description:
      "How to make Nigerian pounded yam (iyan): boil, pound, and serve with egusi or vegetable soup. Texture tips included.",
  },
  "chakalaka-south-africa": {
    title: "Chakalaka Recipe — South African Relish",
    description:
      "How to make chakalaka: spicy South African vegetable relish with beans, peppers, and curry spices for braai plates.",
  },
  "couscous-morocco": {
    title: "Moroccan Couscous Recipe — Friday Steamed Semolina",
    description:
      "How to make Moroccan couscous: steamed semolina with vegetables and broth. Step-by-step method and serving tips.",
  },
  tagine: {
    title: "Tagine Recipe — Moroccan Slow-Cooked Stew",
    description:
      "How to make a Moroccan tagine: spiced stew with meat or vegetables, dried fruit, and slow simmer. Home-cook method.",
  },
  "ful-medames": {
    title: "Ful Medames Recipe — Egyptian Fava Beans",
    description:
      "How to make ful medames: slow-cooked fava beans with garlic, lemon, and olive oil. Egyptian breakfast method.",
  },
  "chicken-yassa-senegal": {
    title: "Chicken Yassa Recipe — Senegalese Onion Lemon",
    description:
      "How to make chicken yassa: marinated chicken with caramelised onions, mustard, and lemon. Senegalese method.",
  },
  "mafe-senegal": {
    title: "Mafé Recipe — Senegalese Peanut Stew",
    description:
      "How to make Senegalese mafé: groundnut stew with meat or vegetables. Ingredients, simmer method, and rice pairing.",
  },
  "ndole-cameroon": {
    title: "Ndolé Recipe — Cameroonian Bitterleaf Stew",
    description:
      "How to make Cameroonian ndolé: bitterleaf and groundnut stew with meat or fish. Ingredients and simmer method.",
  },
  "kenkey-ghana": {
    title: "Kenkey Recipe — Ghanaian Fermented Corn Dumpling",
    description:
      "How to make Ghanaian kenkey: fermented corn dough dumplings served with fish and pepper sauce.",
  },
  "banku-ghana": {
    title: "Banku Recipe — Ghanaian Fermented Dough",
    description:
      "How to make Ghanaian banku: fermented corn and cassava dough for soups, stews, and grilled tilapia.",
  },
  "kelewele-ghana": {
    title: "Kelewele Recipe — Ghanaian Spiced Plantain",
    description:
      "How to make kelewele: ripe plantain fried with ginger, chilli, and spices. Ghanaian street-food method.",
  },
  "efo-riro-nigeria": {
    title: "Efo Riro Recipe — Nigerian Spinach Stew",
    description:
      "How to make efo riro: Nigerian leafy-green stew with peppers, palm oil, and meat or fish. Step-by-step method.",
  },
  "puff-puff": {
    title: "Puff Puff Recipe — Nigerian Fried Dough",
    description:
      "How to make Nigerian puff-puff: sweet yeast dough fried until golden. Street-snack method and tips.",
  },
  chapati: {
    title: "Chapati Recipe — Kenyan Soft Flatbread",
    description:
      "How to make soft, layered Kenyan chapati: knead, rest, coil, and roll the dough, then cook on a hot griddle. Serve with stew, beans, or tea. Makes 8 servings.",
  },
  "nyama-choma": {
    title: "Nyama Choma Recipe — Kenyan Grilled Meat",
    description:
      "How to make nyama choma: Kenyan grilled goat or beef with salt, smoke, and kachumbari. Grill method at home.",
  },
  "sukuma-wiki-kenya": {
    title: "Sukuma Wiki Recipe — Kenyan Collard Greens",
    description:
      "How to make Kenyan sukuma wiki (collard greens): sauté with onion and tomato for a quick everyday side to ugali. Ingredients, method, and tips.",
  },
  "matoke-uganda": {
    title: "Matoke Recipe — Ugandan Steamed Plantain",
    description:
      "How to cook Ugandan matoke: green bananas steamed in banana leaves, mashed until smooth, and served with peanut and tomato sauce. Ingredients and full method.",
  },
  "mandazi-ke": {
    title: "Mandazi Recipe — East African Fried Dough",
    description:
      "How to make mandazi: East African cardamom doughnuts for breakfast or tea. Fry method and tips.",
  },
  "bunny-chow": {
    title: "Bunny Chow Recipe — Durban Curry Loaf",
    description:
      "How to make bunny chow: Durban curry served in a hollowed bread loaf. South African street-food method.",
  },
  "harira-soup": {
    title: "Harira Recipe — Moroccan Tomato Lentil Soup",
    description:
      "How to make harira: Moroccan tomato, lentil, and chickpea soup for Ramadan or weeknights. Method included.",
  },
  koshari: {
    title: "Koshari Recipe — Egyptian Rice Lentil Plate",
    description:
      "How to make koshari (koshary): Egyptian rice, lentils, pasta, and chickpeas under spicy tomato sauce and crispy onions. Layered street-food method.",
  },
  "tibs-sizzling-ethiopian": {
    title: "Tibs Recipe — Ethiopian Sautéed Beef",
    description:
      "How to make Ethiopian tibs: sizzling beef or lamb with onion, chilli, and rosemary. Serve with injera.",
  },
  "bissap-senegal": {
    title: "Bissap Recipe — Senegalese Hibiscus Drink",
    description:
      "How to make bissap: Senegalese hibiscus cooler with mint or fruit. Steep, sweeten, and serve cold.",
  },
  "zobo-drink-nigeria": {
    title: "Zobo Drink Recipe — Nigerian Hibiscus Cooler",
    description:
      "How to make zobo: Nigerian hibiscus drink with ginger and spices. Steep method and serving tips.",
  },
  "pondu-drc": {
    title: "Pondu Recipe — Congolese Cassava Leaf Stew",
    description:
      "How to make Congolese pondu: cassava leaves simmered with palm oil and fish or meat. Serve with fufu.",
  },
  "eru-cameroon": {
    title: "Eru Recipe — Cameroonian Forest Greens Stew",
    description:
      "How to make Cameroonian eru: wild spinach and waterleaf stew with palm oil and smoked fish.",
  },

  // --- Bing Webmaster Dec 27: AI-cited pages without curated snippets ---
  "boo-stew-uganda": {
    title: "Boo Stew Recipe — Acholi Cowpea Leaf Stew (Uganda)",
    description:
      "How to make Ugandan boo: Acholi cowpea leaves simmered in roasted groundnut paste until creamy. Ingredients, method, and millet bread pairing.",
  },
  "queen-cake-uganda": {
    title: "Ugandan Queen Cake Recipe — Tea-Time Sponge Cakes",
    description:
      "How to bake Ugandan queen cakes: buttery lemon-vanilla sponge cakes sold in Kampala cafés and shops. Ingredients, oven method, and tea pairing.",
  },
  "caldo-de-cabrito-guinea-bissau": {
    title: "Caldo de Cabrito Recipe — Guinea-Bissau Goat Soup",
    description:
      "Bissau-Guinean caldo de cabrito: goat broth with cassava, tomato, scotch bonnet, and bay leaf. A Portuguese-African comfort soup, step by step.",
  },
  "kitfo-leb-leb-ethiopia": {
    title: "Kitfo Leb Leb Recipe — Lightly Cooked Ethiopian Kitfo",
    description:
      "Kitfo leb leb: Ethiopian minced beef warmed in niter kibbeh with mitmita instead of served raw. Ingredients, method, and ayib and gomen sides.",
  },
  "somali-biryani-somalia": {
    title: "Somali Biryani Recipe — Bariis Iskukaris with Goat",
    description:
      "Do Somalis eat biryani? Yes: bariis iskukaris is Somalia's one-pot spiced rice with goat or lamb, raisins, and boiled eggs. Ingredients and method.",
  },
  hssoua: {
    title: "Hssoua Recipe — Moroccan Semolina Milk Porridge",
    description:
      "Moroccan hssoua (حسوة): fine semolina or barley porridge cooked in milk and finished with butter, honey, or dates. Ingredients and 15-minute method.",
  },

  // --- Bing Webmaster Dec 27: query-matched titles (pos 1–10, 0% CTR) ---
  sambusa: {
    title: "Somali Sambusa Recipe — Beef or Lamb Samosas",
    description:
      "How to make Somali sambusa with ground beef or lamb: spiced filling, folding the triangles, and frying until crisp. A Ramadan iftar favourite.",
  },
  "tsebhi-derho-eritrea": {
    title: "Tsebhi Derho Recipe — Eritrean Spicy Chicken Stew",
    description:
      "How to make Eritrean tsebhi derho (dorho tsebhi): chicken and boiled eggs in a berbere, tomato, and niter kibbeh sauce. Serve with injera.",
  },
  "sayadeya-rice": {
    title: "Sayadeya Rice Recipe — Egyptian Fisherman's Rice",
    description:
      "How to cook Egyptian sayadeya rice: brown fisherman's rice with caramelised onions, cumin, and cardamom, served with fried or baked fish.",
  },
  "delelele-botswana": {
    title: "Delelele Recipe — Botswana Okra Relish",
    description:
      "How to make Botswana delelele: a slippery okra relish from the northeast, eaten with bogobe (sorghum porridge). Ingredients, method, and tips.",
  },
  "bambucha-equatorial-guinea": {
    title: "Bambucha Recipe — Equatorial Guinea Plantain Mash",
    description:
      "How to make bambucha (Guinea Ecuatorial): pounded plantains mixed with palm oil and dried fish. Ingredients, method, and how it is served.",
  },
  "brochettes-burkina-faso": {
    title: "Brochettes Recipe — Burkina Faso Grilled Skewers",
    description:
      "How to make Burkinabè brochettes: spiced meat skewers grilled over charcoal with an onion and pepper dip, Ouagadougou street-food style.",
  },
  "bouillie-chad": {
    title: "La Bouillie Recipe — Chadian Millet Porridge",
    description:
      "How to make Chadian bouillie: smooth millet or sorghum porridge, Chad's everyday breakfast and sustaining meal. Ingredients, method, and tips.",
  },
  "chigumu-malawi": {
    title: "Chigumu Recipe — Malawian Maize and Banana Cake",
    description:
      "Malawian chigumu: fresh green maize and ripe banana steamed into a sweet cake, about 210 kcal per serving. Ingredients, steaming method, tips.",
  },
  "kop-south-sudan": {
    title: "Kop Recipe — South Sudanese Fermented Sorghum Milk",
    description:
      "What kop is in South Sudan: a fermented sorghum milk drink. How to prepare it at home, how long to ferment it, and how it is served.",
  },
  "stuffed-pigeon-hamam-mahshi": {
    title: "Hamam Mahshi Recipe — Egyptian Stuffed Squab",
    description:
      "Egyptian hamam mahshi: whole squab (pigeon) stuffed with spiced freekeh or rice, simmered, then roasted golden. Ingredients and method.",
  },
  "kunu-aya-nigeria": {
    title: "Kunu Aya Recipe — Nigerian Tiger Nut Milk Drink",
    description:
      "How to make kunu aya (kunnu aya): Nigerian tiger nut milk blended with dates, coconut, and ginger. About 174 kcal per serving. Ingredients and method.",
  },
  "abala-nigeria": {
    title: "Abala Recipe — Nigerian Steamed Cassava Pudding",
    description:
      "How to make Nigerian abala: fermented cassava pudding steamed in banana leaves, a coastal cousin of moi moi. Ingredients, wrapping, and steaming.",
  },
  "puff-puff-cm": {
    title: "Cameroon Puff Puff Recipe — Sweet Fried Dough Balls",
    description:
      "How to make Cameroonian puff puff: sweet yeast dough fried into fluffy golden balls, a street snack across Central and West Africa. Method and tips.",
  },
  "kinche-ethiopia": {
    title: "Kinche Recipe — Ethiopian Cracked Wheat Breakfast",
    description:
      "How to make Ethiopian kinche (qinche): cracked wheat or barley cooked soft and tossed with spiced niter kibbeh. Quick breakfast method and tips.",
  },
  "ugba-nigeria": {
    title: "Ugba Recipe — Nigerian Fermented Oil Bean (Ukpaka)",
    description:
      "How to prepare ugba (ukpaka), the Igbo fermented oil bean, as a spicy palm-oil salad, appetizer, or abacha topping. Ingredients and method.",
  },
  "degue-mali": {
    title: "Dégué Recipe — Malian Millet and Yogurt Dessert",
    description:
      "How to make Malian dégué (degue): millet pearls stirred into sweet yogurt with vanilla and nutmeg. Ingredients, method, and chilling tips.",
  },
  "ladob-banann-seychelles": {
    title: "Ladob Banann Recipe — Seychelles Banana in Coconut",
    description:
      "Seychellois ladob banann: ripe bananas simmered in sweet coconut milk with vanilla and nutmeg. Ingredients, method, and serving tips.",
  },
  "egyptian-lentil-rice": {
    title: "Koshari Asfar Recipe — Egyptian Yellow Lentil Rice",
    description:
      "How to make koshary asfar: Egyptian yellow split lentils cooked with rice, ghee, and cumin, often served with boiled eggs. Ingredients and method.",
  },
  "mullah-bamia-sudan": {
    title: "Mullah Bamia Recipe — Sudanese Okra Stew with Lamb",
    description:
      "How to make Sudanese mullah bamia: a rich, thick okra and lamb stew served over asida or rice. Ingredients, simmer method, and serving tips.",
  },
  "kissangua-angola": {
    title: "Kissangua Recipe — Angolan Fermented Corn Drink",
    description:
      "How to make Angolan kissangua: a lightly fermented, non-alcoholic corn drink (some versions use pineapple skins). Ingredients, ferment time, tips.",
  },
  "chibwabwa-zambia": {
    title: "Chibwabwa Recipe — Zambian Pumpkin Leaves",
    description:
      "How to cook Zambian chibwabwa: pumpkin leaves simmered with groundnuts into a thick relish for nshima. Ingredients, method, and serving tips.",
  },
  "makayabu-drc": {
    title: "Makayabu Recipe — Congolese Salted Fish (DRC)",
    description:
      "How to make Congolese makayabu: salted dried fish desalted and cooked in palm oil sauce with vegetables. Ingredients, method, and serving ideas.",
  },
  "walwal-south-sudan": {
    title: "Walwal Recipe — South Sudanese Sorghum Beer",
    description:
      "What walwal is: South Sudan's milky, tangy fermented sorghum beer for celebrations. How it is brewed, the ingredients, and serving traditions.",
  },
  "lamb-shank-fatteh": {
    title: "Lamb Shank Fatteh Recipe — Egyptian Feast Dish",
    description:
      "Egyptian lamb shank fatteh: braised lamb over toasted bread, buttery rice, and garlic-vinegar sauce. Ingredients, layering method, and tips.",
  },
  "plantain-porridge-nigeria": {
    title: "Unripe Plantain Porridge Recipe — Nigeria",
    description:
      "Nigerian unripe plantain porridge: plantain cooked with palm oil, smoked fish, and greens, about 270 kcal per serving. Ingredients and method.",
  },
  "emahewu-eswatini": {
    title: "Emahewu Recipe — Eswatini Fermented Maize Drink",
    description:
      "How to make Swazi emahewu: a thick, creamy fermented maize-meal drink enjoyed daily in Eswatini. Ingredients, fermentation time, and tips.",
  },
  "caril-de-caracois-mozambique": {
    title: "Caril de Caracóis — Mozambican Snail Curry",
    description:
      "Mozambican caril de caracóis: sea snails cooked in a coconut milk curry with spices. Ingredients, cleaning tips, and simmer method.",
  },
  "shiro-wat-ethiopia": {
    title: "Shiro Wat Recipe — Ethiopian Chickpea Stew",
    description:
      "How to make Ethiopian shiro wat (shiro wot): spiced chickpea flour stew with berbere, about 18 g protein per serving. Use oil in place of niter kibbeh for vegan.",
  },
  "bouye-juice-senegal": {
    title: "Bouye Juice Recipe — Senegalese Baobab Drink",
    description:
      "How to make bouye juice (jus de bouye): Senegal's thick, tangy baobab fruit drink, sweetened and served cold. Ingredients and step-by-step method.",
  },
  "catatos-angola": {
    title: "Catatos Recipe — Angolan Fried Caterpillars",
    description:
      "What catatos taste like: Angolan caterpillars fried crisp with garlic and lemon, a protein-rich delicacy. Ingredients, cleaning, and frying method.",
  },
  "hodzeko-zimbabwe": {
    title: "Hodzeko Recipe — Zimbabwe Chanterelle Mushroom Stew",
    description:
      "How to cook Zimbabwean hodzeko: wild chanterelle mushrooms stewed with onion, tomato, and peanut butter. Ingredients, method, and sadza pairing.",
  },
  "ewa-agoyin-nigeria": {
    title: "Ewa Agoyin Recipe — Nigerian Beans and Pepper Sauce",
    description:
      "How to make ewa agoyin: soft mashed beans with dark agoyin pepper sauce, Lagos's favourite street breakfast. Ingredients, method, and serving tips.",
  },
  "okok-cameroon": {
    title: "Okok Recipe — Cameroonian Gnetum Leaves and Peanuts",
    description:
      "How to cook Cameroonian okok: wild gnetum leaves with ground peanuts, crayfish, and palm oil. Ingredients, method, and cassava pairing.",
  },
  "zaatar-cured-salmon": {
    title: "Za'atar-Cured Salmon with Tzatziki Recipe",
    description:
      "Za'atar-cured salmon: fillet cured with salt, sugar, lemon zest, and za'atar, then sliced thin over tzatziki. Ingredients, curing time, and serving.",
  },
  "bushera-uganda": {
    title: "Bushera Recipe — Ugandan Fermented Millet Drink",
    description:
      "How to make Ugandan bushera: a thick, tangy fermented millet and sorghum drink. Ways it is prepared, ingredients, and step-by-step method.",
  },
  "cafe-touba-senegal": {
    title: "Café Touba Recipe — Senegalese Spiced Coffee",
    description:
      "How to make café Touba: Senegalese coffee roasted with djar (selim pepper) and cloves. Spice ingredients, brewing method, and serving tips.",
  },
  "gomen-ethiopia": {
    title: "Gomen Recipe — Ethiopian Collard Greens",
    description:
      "How to make Ethiopian gomen: collard greens braised until tender with onion, garlic, ginger, and niter kibbeh. Ingredients, method, and serving with injera.",
  },
  "sabaayad-somalia": {
    title: "Sabaayad Recipe — Flaky Somali Flatbread",
    description:
      "How to make Somali sabaayad: flaky pan-fried flatbread like paratha, about 300 kcal per serving. Ingredients, layering method, and frying tips.",
  },
  "futali-malawi": {
    title: "Futali Recipe — Malawian Pumpkin with Groundnuts",
    description:
      "Authentic Malawian futali: pumpkin mashed with groundnut flour into a creamy, filling side dish. Ingredients, method, and serving tips.",
  },
  "egga-egyptian-frittata": {
    title: "Eggah Recipe — Egyptian Herb Frittata",
    description:
      "Egyptian eggah (egga): a baked frittata packed with parsley, dill, onion, and cumin. Ingredients, oven method, and how to serve it.",
  },
  "ogi-nigeria": {
    title: "Ogi (Pap) Recipe — Nigerian Fermented Corn Porridge",
    description:
      "How to make ogi (akamu / pap): Nigerian fermented cereal starch cooked into smooth porridge for breakfast, served with akara or moi moi.",
  },
  "miyan-kubewa-nigeria": {
    title: "Miyan Kubewa Recipe — Hausa Okra and Dawadawa Soup",
    description:
      "How to make miyan kubewa: northern Nigerian okra soup with dawadawa, thinner and earthier than obe ila. Ingredients, method, and tuwo pairing.",
  },
  "kicha-fit-fit-eritrea": {
    title: "Kicha Fit-Fit Recipe — Eritrean Berbere Breakfast",
    description:
      "How to make Eritrean kicha fit-fit: torn flatbread tossed in berbere and spiced butter, served with yogurt. Quick breakfast method and tips.",
  },
  "cabidela-de-galinha-angola": {
    title: "Cabidela Recipe — Angolan Chicken Stew",
    description:
      "Angolan cabidela de galinha: chicken stewed in its own blood with vinegar, a dish of Portuguese origin. Ingredients, method, and funge pairing.",
  },
  "incwancwa-eswatini-fermented": {
    title: "Incwancwa Recipe — Eswatini Sour Maize Porridge",
    description:
      "How to make Swazi incwancwa: tangy fermented maize porridge served thin as a refreshing side. Ingredients, fermentation time, and method.",
  },
  "xalwo-somalia": {
    title: "Xalwo Recipe — Somali Halwa Sweet",
    description:
      "How to make Somali xalwo (halwa): a dense, chewy sweet of cornstarch, sugar, and cardamom served at weddings and Eid. Ingredients and method.",
  },
  "gaat-eritrea": {
    title: "Ga'at Recipe — Eritrean Porridge with Berbere Butter",
    description:
      "How to make Eritrean ga'at (genfo): thick wheat porridge with a well of berbere butter in the centre. Ingredients, stirring method, and serving.",
  },
  "benachin-gambia": {
    title: "Benachin Recipe — Gambian One-Pot Rice with Fish",
    description:
      "How to make Gambian benachin (benechin): one-pot rice with fish, vegetables, and tomato sauce, the national lunch dish. Ingredients and method.",
  },
  "cuscuz-de-milho-cape-verde": {
    title: "Cuscuz Recipe — Cape Verdean Steamed Corn Couscous",
    description:
      "How to make Cape Verdean cuscuz: steamed corn couscous eaten sweet with milk and sugar or savoury with fish. Ingredients and steaming method.",
  },
  "mahshi-cromb-cairo-egypt": {
    title: "Mahshi Kromb Recipe — Egyptian Stuffed Cabbage",
    description:
      "How to make Egyptian mahshi kromb (cromb): cabbage leaves rolled around herbed, spiced rice and simmered in broth. Ingredients and method.",
  },
};

/** Dish encyclopedia pages — keep definitional so they don't steal recipe CTR. */
/** @type {Record<string, SeoOverride>} */
export const DISH_SEO_OVERRIDES = {
  "lumanda-zambia": {
    title: "What Is Lumanda? Zambian Greens Guide",
    description:
      "Lumanda explained: native name, region, how Zambians eat these greens, and a link to the full cooking recipe.",
  },
  "mosutlhane-botswana": {
    title: "What Is Mosutlhane? Botswana Dish Guide",
    description:
      "Mosutlhane in English: origin, cultural context, and how this Botswanan dish is traditionally prepared and served.",
  },
  "isijingi-south-africa": {
    title: "What Is Isijingi? South African Dish Guide",
    description:
      "Isijingi explained: pumpkin-and-maize comfort food from South Africa, cultural notes, and where to find the recipe.",
  },
  "injera-pizza-ethiopian": {
    title: "What Is Injera Pizza? Ethiopian Fusion Guide",
    description:
      "Injera pizza explained: Ethiopian flatbread topped like pizza — origins, variations, and how to cook it at home.",
  },
  injera: {
    title: "What Is Injera? Ethiopian Flatbread Guide",
    description:
      "Injera explained: teff flatbread of Ethiopia and Eritrea, how it’s eaten with stews, and where to find the full recipe.",
  },
  "feseekh-egypt": {
    title: "What Is Feseekh? Egyptian Fermented Fish",
    description:
      "Feseekh (fesikh) explained: Egyptian fermented mullet for Sham El-Nessim, cultural notes, and safety context.",
  },
  "gurasa-sudan": {
    title: "What Is Gurasa? Sudanese Bread Guide",
    description:
      "Gurasa explained: soft Sudanese flatbread, how it differs from injera, and where to cook the full recipe.",
  },
  "burukutu-nigeria": {
    title: "What Is Burukutu? Nigerian Drink Guide",
    description:
      "Burukutu (brukutu) explained: traditional fermented grain drink of Nigeria, taste, and cultural serving context.",
  },
  "katapa-zambia": {
    title: "Katapa Leaves Recipe — Zambian Cassava Greens",
    description:
      "What katapa leaves are: Zambian cassava-leaf relish with groundnuts. How to cook it and serve with nshima.",
  },
  "bonbon-coco-madagascar": {
    title: "What Is Bonbon Coco? Malagasy Coconut Sweet",
    description:
      "Bonbon coco explained: Madagascar coconut sweets, ingredients, and where to find the step-by-step recipe.",
  },
  "mahamri-kenya": {
    title: "What Is Mahamri? Kenyan Tea-Time Bread",
    description:
      "Mahamri explained: Swahili-coast fried bread related to mandazi, tea pairings, and the full cooking recipe.",
  },
  cachupa: {
    title: "What Is Cachupa? Cape Verde National Stew",
    description:
      "Cachupa explained: Cabo Verde’s corn-and-bean stew, rica vs pobre styles, and where to cook the full recipe.",
  },
  "djagacida-cape-verde": {
    title: "What Is Djagacida? Cape Verde Rice Dish",
    description:
      "Djagacida explained: Cape Verdean savory rice, how it differs from cachupa, and the step-by-step recipe.",
  },
  "jollof-rice-liberian": {
    title: "What Is Liberian Jollof? West African Rice",
    description:
      "Liberian jollof explained: how it differs from Nigerian and Ghanaian styles, and where to cook it on LadhaQuest.",
  },
  "kwanga-dr-congo": {
    title: "What Is Kwanga? Congolese Cassava Bread",
    description:
      "Kwanga explained: fermented cassava bread of DR Congo, how it is eaten, and where to find the recipe.",
  },
  "garri-nigeria": {
    title: "What Is Garri? Nigerian Cassava Staple",
    description:
      "Garri explained: Nigerian cassava flakes for eba and snacks, how it is made, and cooking links on LadhaQuest.",
  },
  "bonongwe-malawi": {
    title: "What Is Bonongwe? Malawian Amaranth Greens",
    description:
      "Bonongwe explained: Malawian leafy greens (amaranth), how they are cooked, and the full recipe link.",
  },
};

import { titleWithLocalName } from "./localDishNames.mjs";
import { canonicalRecipeSlug, recipeStorageSlug } from "./recipeSlugAliases.mjs";
import { completeRecipeDescription, recipeDescriptionFacts } from "./seoDescription.mjs";

/**
 * @param {string} slug
 * @param {Record<string, SeoOverride>} table
 */
function lookupOverride(slug, table) {
  if (!slug) return null;
  return table[slug] || table[canonicalRecipeSlug(slug)] || table[recipeStorageSlug(slug)] || null;
}

/**
 * @param {{
 *   slug?: string|null,
 *   name?: string|null,
 *   country?: string|null,
 *   summary?: string|null,
 *   briefDescription?: string|null,
 *   localName?: string|null,
 *   localNames?: string[]|null,
 * }} input
 * @returns {{ title: string, description: string, overridden: boolean }}
 */
export function resolveRecipeSeo(input) {
  const slug = String(input?.slug || "");
  const facts = input?.facts || recipeDescriptionFacts(input?.recipe);
  const override = lookupOverride(slug, RECIPE_SEO_OVERRIDES);

  // Wave-2 holdout: registered wave-2 slugs keep the default title ~50% of the time
  // for a stable GSC CTR comparison (see seoTitleExperiment.mjs). Wave-1 overrides
  // above continue to ship at 100%.
  const wave2Holdout =
    Boolean(override) &&
    SEO_TITLE_WAVE2_SLUGS.has(slug) &&
    !isSeoTitleTreatment(slug);

  if (override && !wave2Holdout) {
    return {
      title: override.title,
      description: completeRecipeDescription({
        text: override.description,
        name: input?.name,
        country: input?.country,
        facts,
        curated: true,
      }),
      overridden: true,
    };
  }
  const name = input?.name || "Recipe";
  const country = input?.country || "";
  const localName =
    String(input?.localName || "").trim() ||
    (Array.isArray(input?.localNames) ? String(input.localNames[0] || "").trim() : "");
  const title = titleWithLocalName({ name, country, localName });
  const description = completeRecipeDescription({
    text: input?.summary || input?.briefDescription || "",
    name,
    country,
    facts,
  });
  return { title, description, overridden: false };
}

/**
 * @param {{ slug?: string|null, name?: string|null, country?: string|null, summary?: string|null }} input
 * @returns {{ title: string, description: string, overridden: boolean }}
 */
export function resolveDishSeo(input) {
  const slug = String(input?.slug || "");
  const override = lookupOverride(slug, DISH_SEO_OVERRIDES);
  if (override) {
    return { title: override.title, description: override.description, overridden: true };
  }
  const name = input?.name || "Dish";
  const country = input?.country || "";
  const title = `${name} | Dish Encyclopedia${country ? ` — ${country}` : ""}`;
  const description =
    input?.summary ||
    `${name}: native name, pronunciation, region, cultural history and where to eat it.`;
  return { title, description, overridden: false };
}

/** Strip trailing slashes from a pathname (keeps "/"). */
export function stripTrailingSlash(pathname) {
  const p = String(pathname || "");
  if (!p || p === "/") return "/";
  return p.replace(/\/+$/, "") || "/";
}

/**
 * Build a slash-free absolute canonical on www.ladhaquest.com.
 * @param {string} pathOrUrl
 */
export function toCanonicalUrl(pathOrUrl) {
  const site = "https://www.ladhaquest.com";
  try {
    const u = new URL(pathOrUrl, site);
    u.hostname = "www.ladhaquest.com";
    u.protocol = "https:";
    u.hash = "";
    u.pathname = stripTrailingSlash(u.pathname);
    return `${u.origin}${u.pathname}${u.search}`;
  } catch {
    const path = stripTrailingSlash(String(pathOrUrl || "/"));
    return `${site}${path.startsWith("/") ? path : `/${path}`}`;
  }
}
