/**
 * Catalog-based ranking lists for /best.
 * These are cooking rankings from published LadhaQuest recipes — not TasteAtlas
 * scores, not invented world awards, and not a global taste poll.
 */

export const BEST_SEO = {
  hub: {
    path: "/best",
    title: "Best African Dishes & Cuisine Rankings | LadhaQuest",
    description:
      "LadhaQuest rankings of African dishes and cuisines: 50 landmark plates, stews, chicken dishes, street food, and 54 cuisines by catalog depth.",
    h1: "Best African dishes and cuisine rankings",
    keywords:
      "best african dishes, african cuisine ranking, 50 best african dishes, best african stews, best african chicken dishes, african street food, ladhaquest rankings",
  },
};

export const BEST_METHODOLOGY =
  "LadhaQuest rankings are cooking lists built from the published catalog. Dish lists favour landmark plates with country attribution, documented ingredients, and a full cookable method. Cuisine lists rank African countries by published recipe count on the coverage ledger. These are not TasteAtlas scores, not paid awards, and not a claim that one cuisine is universally better than another.";

/**
 * @typedef {{ slug: string, name: string, country: string, note: string }} RankedDish
 * @typedef {{
 *   id: string,
 *   path: string,
 *   title: string,
 *   description: string,
 *   h1: string,
 *   keywords: string,
 *   blurb: string,
 *   dishes?: RankedDish[],
 *   kind: "dishes" | "cuisines",
 * }} BestList
 */

/** @type {BestList[]} */
export const BEST_LISTS = [
  {
    id: "african-dishes",
    path: "/best/african-dishes",
    title: "50 Best African Dishes to Cook | LadhaQuest",
    description:
      "Fifty landmark African dishes to cook at home, from jollof rice and injera to koshari, bunny chow, and katapa, each with a published LadhaQuest recipe.",
    h1: "50 best African dishes to cook",
    keywords:
      "best african dishes, 50 best african dishes, african food ranking, jollof rice, koshari, bunny chow, injera, according to ladhaquest",
    blurb:
      "A cook-first list of landmark African plates. Rank follows catalog completeness and how often home cooks search for the dish — not a global taste poll.",
    kind: "dishes",
    dishes: [
      { slug: "jollof-rice-nigeria", name: "Jollof Rice", country: "Nigeria", note: "Party rice and the West African weeknight staple." },
      { slug: "egusi-soup-nigeria", name: "Egusi Soup", country: "Nigeria", note: "Melon-seed stew served with swallow." },
      { slug: "suya", name: "Suya", country: "Nigeria", note: "Spiced grilled skewers and a street-food classic." },
      { slug: "doro-wat-ethiopia", name: "Doro Wat", country: "Ethiopia", note: "Berbere chicken stew with injera." },
      { slug: "injera", name: "Injera", country: "Ethiopia", note: "Teff flatbread that anchors the Ethiopian table." },
      { slug: "kitfo-ethiopia", name: "Kitfo", country: "Ethiopia", note: "Minced beef seasoned with mitmita and niter kibbeh." },
      { slug: "shiro-wat-ethiopia", name: "Shiro Wat", country: "Ethiopia", note: "Chickpea stew for fasting days and weeknights." },
      { slug: "koshari", name: "Koshari", country: "Egypt", note: "Rice, lentils, pasta, and tomato-vinegar sauce." },
      { slug: "ful-medames", name: "Ful Medames", country: "Egypt", note: "Slow-cooked fava beans for breakfast." },
      { slug: "couscous-morocco", name: "Couscous", country: "Morocco", note: "Steamed semolina with vegetables and broth." },
      { slug: "tagine", name: "Tagine", country: "Morocco", note: "Slow-cooked stew named for the pot." },
      { slug: "thieboudienne", name: "Thieboudienne", country: "Senegal", note: "Senegalese fish and rice, also called ceebu jën." },
      { slug: "chicken-yassa-senegal", name: "Chicken Yassa", country: "Senegal", note: "Onion-lemon chicken over rice." },
      { slug: "banku-and-tilapia-ghana", name: "Banku and Tilapia", country: "Ghana", note: "Fermented corn-cassava swallow with grilled fish." },
      { slug: "fufu-ghana", name: "Fufu", country: "Ghana", note: "Pounded cassava and plantain swallow." },
      { slug: "bobotie", name: "Bobotie", country: "South Africa", note: "Spiced mince bake with egg custard." },
      { slug: "bunny-chow", name: "Bunny Chow", country: "South Africa", note: "Durban curry served in a hollowed loaf." },
      { slug: "braai-south-africa", name: "Braai", country: "South Africa", note: "South African barbecue as a social meal." },
      { slug: "chakalaka-south-africa", name: "Chakalaka", country: "South Africa", note: "Spicy vegetable relish for pap and braai." },
      { slug: "vetkoek-south-africa", name: "Vetkoek", country: "South Africa", note: "Fried dough filled with mince or jam." },
      { slug: "nyama-choma", name: "Nyama Choma", country: "Kenya", note: "Grilled goat or beef with kachumbari." },
      { slug: "ugali-na-samaki", name: "Ugali na Samaki", country: "Kenya", note: "Maize meal with fish, a daily East African plate." },
      { slug: "irio-kenya", name: "Irio", country: "Kenya", note: "Mashed peas, potato, and maize greens." },
      { slug: "mahamri-kenya", name: "Mahamri", country: "Kenya", note: "Cardamom fried bread of the Swahili coast." },
      { slug: "mandazi-ke", name: "Mandazi", country: "Kenya", note: "East African fried dough for tea." },
      { slug: "sukuma-wiki-kenya", name: "Sukuma Wiki", country: "Kenya", note: "Collard greens cooked with onion and tomato." },
      { slug: "urojo-tanzania", name: "Urojo", country: "Tanzania", note: "Zanzibar mix: tangy street soup." },
      { slug: "pilau-kenya", name: "Pilau", country: "Kenya", note: "Spiced rice for weekends and celebrations." },
      { slug: "katapa-zambia", name: "Katapa", country: "Zambia", note: "Pounded cassava leaves in groundnut sauce." },
      { slug: "cachupa", name: "Cachupa", country: "Cape Verde", note: "Slow corn and bean stew of the islands." },
      { slug: "moambe-chicken-drc", name: "Moambe Chicken", country: "DR Congo", note: "Palm-nut chicken stew of Central Africa." },
      { slug: "pepper-soup-nigeria", name: "Pepper Soup", country: "Nigeria", note: "Hot, aromatic broth for fish or goat." },
      { slug: "puff-puff", name: "Puff-Puff", country: "Nigeria", note: "Fried dough snack sold at markets." },
      { slug: "chin-chin-nigeria", name: "Chin Chin", country: "Nigeria", note: "Crunchy fried pastry for celebrations." },
      { slug: "kuku-paka-kenya", name: "Kuku Paka", country: "Kenya", note: "Coastal chicken in coconut sauce." },
      { slug: "piri-piri-chicken-mozambique", name: "Piri-Piri Chicken", country: "Mozambique", note: "Bird's-eye chilli grill classic." },
      { slug: "bonbon-coco-madagascar", name: "Bonbon Coco", country: "Madagascar", note: "Coconut sweet of the Malagasy coast." },
      { slug: "chapati", name: "Chapati", country: "Kenya", note: "Layered East African flatbread." },
      { slug: "githeri-kenya", name: "Githeri", country: "Kenya", note: "Maize and beans, a filling one-pot meal." },
      { slug: "beef-stew-ugali-kenya", name: "Beef Stew with Ugali", country: "Kenya", note: "Everyday stew over maize meal." },
      { slug: "chakery-senegal", name: "Chakery", country: "Senegal", note: "Millet couscous dessert, also called thiakry." },
      { slug: "calulu-sao-tome", name: "Calulu", country: "São Tomé", note: "Fish and greens stew of the Gulf of Guinea." },
      { slug: "vindaye-poisson-mauritius", name: "Vindaye Poisson", country: "Mauritius", note: "Mustard-pickled fish of the Creole islands." },
      { slug: "rfissa-trid-chicken-morocco", name: "Rfissa", country: "Morocco", note: "Shredded msemen with chicken and lentils." },
      { slug: "classic-chicken-molokhia", name: "Molokhia", country: "Egypt", note: "Jute-leaf stew served with rice or bread." },
      { slug: "mbaazi-za-nazi-kenya", name: "Mbaazi za Nazi", country: "Kenya", note: "Pigeon peas in coconut milk." },
      { slug: "mutura-kenya", name: "Mutura", country: "Kenya", note: "Kenyan grilled sausage, a roadside favourite." },
      { slug: "uji-kenya", name: "Uji", country: "Kenya", note: "Fermented porridge for breakfast." },
      { slug: "kachumbari", name: "Kachumbari", country: "Kenya", note: "Tomato-onion salad served with grilled meat." },
      { slug: "kenyan-chai", name: "Kenyan Chai", country: "Kenya", note: "Spiced milk tea of East African breakfasts." },
    ],
  },
  {
    id: "african-stews",
    path: "/best/african-stews",
    title: "Best African Stews and Soups | LadhaQuest",
    description:
      "The best African stews and soups to cook: egusi, doro wat, yassa, pepper soup, tagine, moambe, and cassava-leaf sauces with full LadhaQuest recipes.",
    h1: "Best African stews and soups",
    keywords:
      "best african stews, african soup recipes, egusi soup, doro wat, yassa, pepper soup, tagine, moambe",
    blurb:
      "Sauce-first cooking is the backbone of African home kitchens. These stews are ranked as cookable landmark plates, not as a global taste contest.",
    kind: "dishes",
    dishes: [
      { slug: "egusi-soup-nigeria", name: "Egusi Soup", country: "Nigeria", note: "Melon-seed stew with leafy greens." },
      { slug: "doro-wat-ethiopia", name: "Doro Wat", country: "Ethiopia", note: "Slow berbere chicken stew." },
      { slug: "chicken-yassa-senegal", name: "Chicken Yassa", country: "Senegal", note: "Caramelised onion and lemon chicken." },
      { slug: "pepper-soup-nigeria", name: "Pepper Soup", country: "Nigeria", note: "Clear, spicy broth." },
      { slug: "tagine", name: "Tagine", country: "Morocco", note: "Covered-pot stew with spices and fruit or olives." },
      { slug: "moambe-chicken-drc", name: "Moambe Chicken", country: "DR Congo", note: "Palm-butter chicken." },
      { slug: "shiro-wat-ethiopia", name: "Shiro Wat", country: "Ethiopia", note: "Chickpea and berbere stew." },
      { slug: "thieboudienne", name: "Thieboudienne", country: "Senegal", note: "Fish, broken rice, and vegetable sauce." },
      { slug: "katapa-zambia", name: "Katapa", country: "Zambia", note: "Cassava leaves pounded into sauce." },
      { slug: "classic-chicken-molokhia", name: "Molokhia", country: "Egypt", note: "Green jute-leaf stew." },
      { slug: "groundnut-stew-ghana", name: "Groundnut Stew", country: "Ghana", note: "Peanut sauce with chicken or vegetables." },
      { slug: "beef-stew-ugali-kenya", name: "Beef Stew", country: "Kenya", note: "Tomato-onion stew for ugali." },
      { slug: "ndole-cameroon", name: "Ndolé", country: "Cameroon", note: "Bitterleaf and groundnut stew." },
      { slug: "eru-cameroon", name: "Eru", country: "Cameroon", note: "Wild greens cooked with waterleaf." },
      { slug: "maafe-senegal", name: "Maafe", country: "Senegal", note: "West African peanut stew." },
    ],
  },
  {
    id: "african-chicken-dishes",
    path: "/best/african-chicken-dishes",
    title: "Best African Chicken Dishes | LadhaQuest",
    description:
      "Best African chicken dishes to cook: doro wat, chicken yassa, kuku paka, piri-piri, moambe, and tagine, with country attribution on LadhaQuest.",
    h1: "Best African chicken dishes",
    keywords:
      "best african chicken dishes, african chicken recipes, doro wat, chicken yassa, kuku paka, piri piri chicken, moambe",
    blurb:
      "Chicken plates that define regional African cooking. Each entry is a published LadhaQuest recipe you can cook, not a restaurant ranking.",
    kind: "dishes",
    dishes: [
      { slug: "doro-wat-ethiopia", name: "Doro Wat", country: "Ethiopia", note: "Berbere chicken with hard-boiled eggs." },
      { slug: "chicken-yassa-senegal", name: "Chicken Yassa", country: "Senegal", note: "Onion-lemon marinade." },
      { slug: "kuku-paka-kenya", name: "Kuku Paka", country: "Kenya", note: "Coconut coastal chicken." },
      { slug: "piri-piri-chicken-mozambique", name: "Piri-Piri Chicken", country: "Mozambique", note: "Chilli grill classic." },
      { slug: "moambe-chicken-drc", name: "Moambe Chicken", country: "DR Congo", note: "Palm-nut sauce." },
      { slug: "nyembwe-chicken-gabon", name: "Nyembwe Chicken", country: "Gabon", note: "Palm-butter chicken of Gabon." },
      { slug: "rfissa-trid-chicken-morocco", name: "Rfissa", country: "Morocco", note: "Chicken, lentils, and shredded bread." },
      { slug: "chicken-preserved-lemon-olives-tagine-morocco", name: "Chicken Tagine", country: "Morocco", note: "Preserved lemon and olives." },
      { slug: "ingoho-luhya-chicken-kenya", name: "Ingoho", country: "Kenya", note: "Luhya chicken cooked with traditional greens." },
      { slug: "bicycle-chicken-ouaga-burkina-faso", name: "Poulet Bicyclette", country: "Burkina Faso", note: "Ouagadougou street chicken." },
      { slug: "akpeteshie-chicken-ghana", name: "Akpeteshie Chicken", country: "Ghana", note: "Ghanaian chicken with local spirit marinade." },
      { slug: "wandegeya-street-chicken-uganda", name: "Wandegeya Street Chicken", country: "Uganda", note: "Kampala roadside grill." },
      { slug: "classic-chicken-molokhia", name: "Chicken Molokhia", country: "Egypt", note: "Chicken with jute-leaf stew." },
      { slug: "yassa-guinar-chicken-senegal-gambia", name: "Yassa Guinar", country: "Senegal", note: "Regional yassa variation." },
      { slug: "grilled-chicken-shish-taouk", name: "Shish Taouk", country: "Egypt", note: "Garlic-lemon grilled chicken." },
    ],
  },
  {
    id: "african-street-food",
    path: "/best/african-street-food",
    title: "Best African Street Food to Cook | LadhaQuest",
    description:
      "African street food you can cook at home: suya, bunny chow, urojo, mandazi, puff-puff, nyama choma, and vetkoek, with market-style seasoning.",
    h1: "Best African street food to cook at home",
    keywords:
      "african street food, best african street food, suya, bunny chow, urojo, mandazi, puff puff, nyama choma, vetkoek",
    blurb:
      "Market and roadside plates that travel well into a home kitchen. Ranked as cookable classics from the LadhaQuest catalog.",
    kind: "dishes",
    dishes: [
      { slug: "suya", name: "Suya", country: "Nigeria", note: "Yaji-spiced skewers." },
      { slug: "bunny-chow", name: "Bunny Chow", country: "South Africa", note: "Durban curry loaf." },
      { slug: "urojo-tanzania", name: "Urojo", country: "Tanzania", note: "Zanzibar mix soup." },
      { slug: "nyama-choma", name: "Nyama Choma", country: "Kenya", note: "Open-fire grilled meat." },
      { slug: "braai-south-africa", name: "Braai", country: "South Africa", note: "Fire cooking as a gathering." },
      { slug: "puff-puff", name: "Puff-Puff", country: "Nigeria", note: "Sweet fried dough." },
      { slug: "mandazi-ke", name: "Mandazi", country: "Kenya", note: "Tea-time fried bread." },
      { slug: "mahamri-kenya", name: "Mahamri", country: "Kenya", note: "Coconut-cardamom mandazi cousin." },
      { slug: "chin-chin-nigeria", name: "Chin Chin", country: "Nigeria", note: "Crunchy celebration snack." },
      { slug: "vetkoek-south-africa", name: "Vetkoek", country: "South Africa", note: "Fried dough with savoury filling." },
      { slug: "samosa-kenya", name: "Samosa", country: "Kenya", note: "Spiced pastry of the Swahili coast." },
      { slug: "mahindi-choma-kenya", name: "Mahindi Choma", country: "Kenya", note: "Roasted maize with chilli and lime." },
      { slug: "mutura-kenya", name: "Mutura", country: "Kenya", note: "Grilled sausage from the roadside." },
      { slug: "bicycle-chicken-ouaga-burkina-faso", name: "Poulet Bicyclette", country: "Burkina Faso", note: "Charcoal street chicken." },
      { slug: "wandegeya-street-chicken-uganda", name: "Street Chicken", country: "Uganda", note: "Kampala grill plate." },
    ],
  },
  {
    id: "african-cuisines",
    path: "/best/african-cuisines",
    title: "African Cuisine Ranking by Catalog Depth | LadhaQuest",
    description:
      "Rank African cuisines by published LadhaQuest recipe depth across all 54 countries, then open each country food guide to cook landmark dishes.",
    h1: "African cuisine ranking by catalog depth",
    keywords:
      "african cuisine ranking, best african cuisines, african food by country, 54 african countries, ladhaquest cuisine ranking",
    blurb:
      "This ranking orders African cuisines by how many published recipes LadhaQuest currently documents. A higher count means more cookable coverage, not a verdict that one culture tastes better than another.",
    kind: "cuisines",
  },
];

/**
 * @param {string} path
 * @returns {BestList | null}
 */
export function getBestList(path) {
  const key = path.startsWith("/") ? path : `/${path}`;
  return BEST_LISTS.find((list) => list.path === key) || null;
}

export function listBestPaths() {
  return [BEST_SEO.hub.path, ...BEST_LISTS.map((list) => list.path)];
}
