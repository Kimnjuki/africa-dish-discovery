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
 * }} ComparisonGuide
 */

/** @type {ComparisonGuide[]} */
export const COMPARISON_GUIDES = [
  {
    path: "/guides/ugali-vs-fufu",
    title: "Ugali vs Fufu: Taste, Texture & How to Cook Each",
    description:
      "Ugali vs fufu: maize porridge vs cassava swallow — taste, texture, regions, and how to cook each African staple.",
    h1: "Ugali vs Fufu: Differences in Taste, Texture and How to Cook Each",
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
      { href: "/guides/jollof-vs-fried-rice", label: "Jollof vs fried rice" },
      { href: "/guides/nyama-choma-vs-suya", label: "Nyama choma vs suya" },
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
      { href: "/guides/ugali-vs-fufu", label: "Ugali vs fufu" },
      { href: "/guides/nyama-choma-vs-suya", label: "Nyama choma vs suya" },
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
      { href: "/guides/jollof-vs-fried-rice", label: "Jollof vs fried rice" },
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
