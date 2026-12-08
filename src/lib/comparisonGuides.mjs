/**
 * Comparison-intent SEO guides (Ugali vs Fufu, Jollof vs Fried Rice, etc.).
 */

/**
 * @typedef {{
 *   path: string,
 *   title: string,
 *   description: string,
 *   h1: string,
 *   keywords: string,
 *   directAnswer: string,
 *   intro: string,
 *   sections: { heading: string, paragraphs: string[] }[],
 *   faqs: { q: string, a: string }[],
 *   recipeLinks: { href: string, label: string }[],
 *   related: { href: string, label: string }[],
 *   table?: { caption: string, columns: string[], rows: string[][] },
 * }} ComparisonGuide
 */

/** @type {ComparisonGuide[]} */
export const COMPARISON_GUIDES = [
  {
    path: "/guides/ugali-vs-fufu",
    title: "Ugali vs Fufu: Taste, Texture & How to Cook Each",
    description:
      "Ugali is firm maize porridge; fufu is a smooth cassava swallow. Compare taste and texture, then cook both with ingredients you can find abroad.",
    h1: "Ugali vs Fufu: Differences in Taste, Texture and How to Cook Each",
    table: {
      caption: "Ugali and fufu at a glance",
      columns: ["", "Ugali", "Fufu"],
      rows: [
        ["Main starch", "White maize meal", "Cassava, plantain, or yam"],
        ["Texture", "Firm and sliceable", "Smooth and stretchy"],
        ["Where it is daily food", "East and Southern Africa", "West and Central Africa"],
        ["Typical pairing", "Greens, stews, grilled fish", "Egusi, light soup, palm-oil stews"],
      ],
    },
    keywords: "ugali vs fufu, what is ugali made of, fufu recipe West Africa, African staple foods",
    directAnswer:
      "Ugali is a firm East and Southern African maize porridge; fufu is a smoother West and Central African swallow often made from cassava, plantain, or yam. Both scoop stews, but they differ in grain, stretch, and regional pairings.",
    intro:
      "Searches for ugali vs fufu usually want a clear decision: which starch fits tonight’s stew, and how each is made. This guide compares ingredients, texture, geography, and serving ideas.",
    sections: [
      {
        heading: "Ingredients and texture",
        paragraphs: [
          "Ugali is typically white maize flour cooked with water until it pulls from the pot in a firm mound you can slice. Fufu is pounded or processed into a stretchy, smoother dough — cassava fufu, plantain fufu, or yam-based versions are common.",
          "If you want a maize taste and a denser bite for greens and meat stews, choose ugali. If you want a neutral, elastic scoop for egusi, light soups, or palm-oil stews, choose fufu.",
        ],
      },
      {
        heading: "Where each staple shines",
        paragraphs: [
          "Ugali (and cousins pap, sadza, nsima) dominates Kenya, Tanzania, Uganda, Malawi, Zambia, and much of Southern Africa. Fufu is central to Nigerian, Ghanaian, Cameroonian, and many West/Central African tables.",
          "Serving suggestions: ugali with sukuma wiki or beef stew; fufu with egusi, light soup, or groundnut stew. Explore Kenyan and West African recipe hubs for full menus.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is ugali and fufu the same?",
        a: "No. Ugali is a firm maize porridge from East and Southern Africa. Fufu is a smoother swallow, usually cassava, plantain, or yam, from West and Central Africa.",
      },
      {
        q: "Is ugali healthier than fufu?",
        a: "Both are primarily carbohydrate staples. Nutrition depends on the flour used and what you serve alongside them — greens, legumes, and lean proteins matter more than the starch alone.",
      },
      {
        q: "Can I substitute ugali for fufu?",
        a: "In a pinch yes for scooping sauce, but expect a firmer, corn-forward bite instead of fufu’s smooth stretch. Match the stew style to the starch when you can.",
      },
    ],
    recipeLinks: [
      { href: "/recipe/beef-stew-ugali-kenya", label: "Beef stew with ugali" },
      { href: "/african-staple-foods", label: "African staple foods guide" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
    related: [
      { href: "/guides/jollof-by-country", label: "Jollof by country" },
      { href: "/guides/injera-vs-canjeero-vs-lahoh", label: "Injera vs canjeero vs lahoh" },
      { href: "/guides/mandazi-vs-puff-puff-vs-magwinya", label: "Mandazi vs puff-puff vs magwinya" },
    ],
  },
  {
    path: "/guides/jollof-vs-fried-rice",
    title: "Jollof Rice vs Fried Rice | African Party Rice Compared",
    description:
      "Jollof rice vs fried rice: cooking method, flavor base, when to serve each, and links to Nigerian and party rice recipes.",
    h1: "Jollof Rice vs Fried Rice: Which Should You Cook?",
    keywords: "jollof rice vs fried rice, easy Nigerian jollof rice recipe, African fried rice",
    directAnswer:
      "Jollof rice is cooked in a tomato-pepper base so grains absorb the sauce; African fried rice is usually stir-fried with pre-cooked rice, vegetables, and savory seasonings. Choose jollof for parties and deep pepper flavor; choose fried rice for faster vegetable-packed plates.",
    intro:
      "Both dishes show up at Nigerian and West African celebrations, but the technique and flavor profile differ. Use this comparison to pick the right pot for your menu.",
    sections: [
      {
        heading: "Method and flavor",
        paragraphs: [
          "Jollof builds a blended pepper-tomato base, fries it down, then steams rice in that sauce. Fried rice starts with cooked rice tossed hot with aromatics, mixed vegetables, and seasonings — closer to wok technique than one-pot absorption.",
          "Jollof should taste of party pepper sauce and smoky depth. Fried rice should taste bright, savory, and textured with veg. Neither should be soggy.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is jollof the same as Spanish rice?",
        a: "No. They both use tomato, but jollof’s pepper blend, spice profile, and West African technique are distinct.",
      },
    ],
    recipeLinks: [
      { href: "/recipe/jollof-rice-nigeria", label: "Nigerian jollof rice" },
      { href: "/nigerian-recipes", label: "Nigerian recipes hub" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
    related: [
      { href: "/guides/jollof-by-country", label: "Jollof by country" },
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
    ],
  },
  {
    path: "/guides/nyama-choma-vs-suya",
    title: "Nyama Choma vs Suya | East vs West African Grilled Meat",
    description:
      "Nyama choma vs suya: marinades, spice, regions, and how to grill each African barbecue style at home.",
    h1: "Nyama Choma vs Suya: East and West African Grill Compared",
    keywords: "nyama choma vs suya, nyama choma marinade recipe, suya spice substitute",
    directAnswer:
      "Nyama choma is Kenyan and East African grilled meat, often simply salted and fire-kissed; suya is Nigerian skewered meat coated in peanut-chili spice. Both are grilled, but seasoning philosophy and side dishes differ.",
    intro:
      "Comparison searches for nyama choma vs suya want regional clarity and cooking cues. Here is how the two grill traditions differ and how to try each at home.",
    sections: [
      {
        heading: "Seasoning and sides",
        paragraphs: [
          "Nyama choma leans on quality meat, salt, and charcoal, served with ugali, kachumbari, or greens. Suya relies on yaji (suya spice) with groundnuts and chili, often with onions and sliced tomatoes.",
          "Abroad, approximate suya spice with peanut and chili blends, and cook nyama choma with a hot grill and minimal marinade for a cleaner beef flavor.",
        ],
      },
    ],
    faqs: [
      {
        q: "Which is spicier, suya or nyama choma?",
        a: "Suya is typically spicier because of yaji chili-peanut rub. Nyama choma is usually milder unless a hot relish is served alongside.",
      },
    ],
    recipeLinks: [
      { href: "/recipe/suya-nigeria", label: "Nigerian suya" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
      { href: "/african-ingredients", label: "Suya spice substitutes" },
    ],
    related: [
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
      { href: "/guides/jollof-by-country", label: "Jollof by country" },
    ],
  },
  {
    path: "/guides/jollof-by-country",
    title: "Jollof Compared: Nigeria, Ghana, Senegal & Liberia",
    description:
      "Nigerian, Ghanaian, Senegalese and Liberian jollof are not the same rice. Compare tomato, smoke and heat, then cook the style that fits your table.",
    h1: "Jollof Rice Compared: Nigeria, Ghana, Senegal and Liberia",
    keywords:
      "nigerian vs ghanaian jollof, liberian jollof, thieboudienne vs jollof, west african rice",
    directAnswer:
      "These are related one-pot tomato rice dishes, not copies of each other. Nigerian jollof is often smoky party rice, Ghanaian jollof leans aromatic and vegetable-friendly, Senegalese thieboudienne is fish and vegetables with broken rice, and Liberian jollof has its own seasoning balance.",
    intro:
      "People searching jollof usually want to know which country’s pot to cook. Use the table to choose, then open the matching recipe instead of treating every red rice as the same dish.",
    table: {
      caption: "Four West African tomato rice styles",
      columns: ["Style", "What defines it", "Best first cook"],
      rows: [
        ["Nigeria", "Pepper-tomato base, often smoky party rice", "Nigerian jollof recipe"],
        ["Ghana", "Aromatic tomato rice, often with more vegetables", "Ghanaian recipes hub"],
        ["Senegal", "Thieboudienne: fish, vegetables, broken rice", "Thieboudienne recipe"],
        ["Liberia", "Tomato one-pot rice with its own seasoning", "Liberian jollof recipe"],
      ],
    },
    sections: [
      {
        heading: "What actually changes between pots",
        paragraphs: [
          "The shared idea is rice cooked in a tomato-pepper sauce until the grains take on the stew. The split is the base, the protein, and the finish: smoke and long-grain party rice in many Nigerian pots; a fragrant, often more vegetable-heavy Ghanaian pot; Senegalese thieboudienne built around fish and a vegetable bed; Liberian jollof seasoned as its own dish rather than a clone of Lagos party rice.",
          "Thieboudienne is the historical cousin people cite when they talk about jollof’s roots. Call it related, not identical: the fish, vegetables, and broken rice are the point of the Senegalese plate.",
        ],
      },
      {
        heading: "How to choose tonight",
        paragraphs: [
          "Cook Nigerian jollof when you want the smoky party pot. Open the Ghana hub for Ghanaian party rice and the stews served with it. Cook thieboudienne when fish and vegetables should lead. Cook the Liberian recipe when that is the plate you were asked for.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is Ghanaian jollof the same as Nigerian jollof?",
        a: "No. Both are tomato rice, but the spice, smoke, rice, and vegetables are cooked differently. Use the country recipe or hub instead of one generic method.",
      },
      {
        q: "Is thieboudienne the same as jollof?",
        a: "They are related one-pot tomato rice dishes. Thieboudienne is the Senegalese fish-and-vegetable version, usually with broken rice, and should be cooked from its own recipe.",
      },
    ],
    recipeLinks: [
      { href: "/recipe/jollof-rice-nigeria", label: "Nigerian jollof rice" },
      { href: "/recipe/jollof-rice-liberian", label: "Liberian jollof rice" },
      { href: "/recipe/thieboudienne", label: "Senegalese thieboudienne" },
      { href: "/ghanaian-recipes", label: "Ghanaian recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
    related: [
      { href: "/guides/jollof-vs-fried-rice", label: "Jollof vs fried rice" },
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
    ],
  },
  {
    path: "/guides/injera-vs-canjeero-vs-lahoh",
    title: "Injera vs Canjeero vs Lahoh: Taste & Texture",
    description:
      "Injera, canjeero and lahoh are spongy fermented flatbreads with different sourness and thickness. Compare them, then cook the one you can source.",
    h1: "Injera vs Canjeero vs Lahoh: Differences in Taste, Texture and How to Cook Each",
    keywords: "injera vs canjeero, lahoh vs injera, somali canjeero, djibouti lahoh, ethiopian injera",
    directAnswer:
      "All three are fermented, spongy flatbreads. Injera is the large, sour teff platter of Ethiopia and Eritrea. Canjeero is the smaller, milder Somali breakfast bread. Lahoh is the Horn of Africa pancake, often wheat-based and a bit thinner.",
    intro:
      "Searching one name often means you tasted another. This page separates them so you ferment the right batter and serve it the way that cuisine expects.",
    table: {
      caption: "Injera, canjeero and lahoh",
      columns: ["Bread", "Grain and sourness", "How it is eaten"],
      rows: [
        ["Injera", "Teff, distinctly sour, large and spongy", "Platter for wot and stews"],
        ["Canjeero", "Often milder and smaller than injera", "Somali breakfast or with stew"],
        ["Lahoh", "Often wheat, spongy, a little thinner", "Djibouti and Somali meals"],
      ],
    },
    sections: [
      {
        heading: "Taste, grain, and size",
        paragraphs: [
          "Injera’s sourness comes from a teff batter left to ferment, cooked into a wide spongy sheet that doubles as the plate. Canjeero (also spelled canjeelo) is the Somali cousin: usually smaller rounds, often less sharply sour, and welcome at breakfast with ghee, honey, or a stew. Lahoh sits close to canjeero in the Horn of Africa and across the Gulf, frequently made with wheat and cooked as a thinner sponge pancake.",
          "If a recipe simply says “injera” and you are cooking a Somali or Djiboutian meal, switch to canjeero or lahoh. The stews and the sweetness expectations are not the same.",
        ],
      },
      {
        heading: "What to cook first",
        paragraphs: [
          "Start with injera when you want Ethiopian or Eritrean stews on a sour teff bread. Start with canjeero for a Somali breakfast. Start with lahoh when the meal is Djiboutian. Teff, sorghum, and wheat behave differently, so follow the recipe’s grain instead of swapping silently.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is canjeero the same as injera?",
        a: "They are related fermented flatbreads. Canjeero is typically smaller and milder; injera is the large sour teff platter.",
      },
      {
        q: "What is lahoh made of?",
        a: "Lahoh is a spongy fermented pancake from the Horn of Africa, often wheat-based, served in Djibouti and Somalia. Use the lahoh recipe rather than an injera batter.",
      },
    ],
    recipeLinks: [
      { href: "/recipe/injera", label: "Ethiopian injera" },
      { href: "/recipe/canjeero-somalia", label: "Somali canjeero" },
      { href: "/recipe/lahoh-djibouti", label: "Djiboutian lahoh" },
      { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
    ],
    related: [
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
      { href: "/guides/mandazi-vs-puff-puff-vs-magwinya", label: "Mandazi vs puff-puff vs magwinya" },
    ],
  },
  {
    path: "/guides/mandazi-vs-puff-puff-vs-magwinya",
    title: "Mandazi vs Puff-Puff vs Magwinya",
    description:
      "Mandazi, puff-puff and magwinya are fried doughs with different spice, sweetness and shape. Compare them, then fry the one that matches your tea table.",
    h1: "Mandazi vs Puff-Puff vs Magwinya: Differences in Taste, Texture and How to Cook Each",
    keywords: "mandazi vs puff puff, magwinya vs mandazi, kenyan mandazi, nigerian puff puff, fat cakes",
    directAnswer:
      "All three are fried yeast doughs. Mandazi is the East African tea bread, often with cardamom or coconut and a lighter sweetness. Puff-puff is the round, sweeter West African doughnut. Magwinya, or fat cakes, is the Southern African round fried dough, usually less spiced.",
    intro:
      "The names get swapped in diaspora shops. The dough method is similar; the spice, sugar, and shape tell you which recipe you actually want.",
    table: {
      caption: "Three African fried doughs",
      columns: ["Dough", "Flavor cue", "Typical shape"],
      rows: [
        ["Mandazi", "Cardamom or coconut, lightly sweet", "Triangle or round, East Africa"],
        ["Puff-puff", "Sweeter yeast dough, little or no cardamom", "Round balls, West Africa"],
        ["Magwinya", "Simple yeast dough, mild spice", "Round fat cakes, Southern Africa"],
      ],
    },
    sections: [
      {
        heading: "Spice, sugar, and when they are eaten",
        paragraphs: [
          "Mandazi belongs to the Swahili coast tea table: a soft fry, often scented with cardamom and sometimes coconut milk, eaten with chai. Puff-puff is the West African street and party doughnut — round, golden, and sweeter, sold by the bag. Magwinya (vetkoek’s close cousin in everyday speech, though recipes vary) is the South African and Botswanan fat cake: round, filling, and usually plain enough to take with tea, mince, or polony.",
          "Do not add a heavy cardamom dose to a puff-puff recipe and still call it puff-puff. If you want that spice, cook mandazi.",
        ],
      },
      {
        heading: "Which one to fry",
        paragraphs: [
          "Choose mandazi for Kenyan or Tanzanian tea. Choose puff-puff for a Nigerian party tray. Choose magwinya when the request is South African or Botswanan fat cakes. All three need hot oil and a yeast dough that has risen; the recipe, not the oil, carries the identity.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is mandazi the same as puff-puff?",
        a: "No. Both are fried yeast doughs. Mandazi is usually less sweet and often flavored with cardamom or coconut. Puff-puff is rounder and sweeter.",
      },
      {
        q: "What is magwinya?",
        a: "Magwinya are South African and Botswanan fat cakes: round fried yeast dough, milder in spice than mandazi, eaten with tea or savory fillings.",
      },
    ],
    recipeLinks: [
      { href: "/recipe/mandazi", label: "Mandazi" },
      { href: "/recipe/puff-puff", label: "Puff-puff" },
      { href: "/recipe/magwinya-botswana", label: "Magwinya" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
    ],
    related: [
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
      { href: "/guides/injera-vs-canjeero-vs-lahoh", label: "Injera vs canjeero vs lahoh" },
    ],
  },
];

const byPath = new Map(COMPARISON_GUIDES.map((g) => [g.path, g]));

/** @param {string} path */
export function getComparisonGuide(path) {
  if (!path) return null;
  const key = path.startsWith("/") ? path : `/${path}`;
  return byPath.get(key) || null;
}

export function listComparisonGuidePaths() {
  return COMPARISON_GUIDES.map((g) => g.path);
}
