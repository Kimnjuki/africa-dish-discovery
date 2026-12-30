export type SeasonalCollection = {
  slug: string;
  title: string;
  /** Optional hand-written search title, at most 60 characters. */
  seoTitle?: string;
  description: string;
  /** Month numbers 1-12 when this collection is featured on home/hub */
  activeMonths: number[];
  heroNote: string;
  recipeSlugs: string[];
  links: { href: string; label: string }[];
};

export const SEASONAL_COLLECTIONS: SeasonalCollection[] = [
  {
    slug: "ramadan-iftar",
    title: "Ramadan iftar ideas",
    description:
      "African iftar plates for Ramadan: light soups, dates-friendly dishes, grilled meats, and shareable rice meals to break the fast with family.",
    activeMonths: [2, 3, 4],
    heroNote: "Favor soups, grilled meats, and gentle spices after a long day.",
    recipeSlugs: ["chicken-yassa-senegal", "koshari", "pepper-soup-nigeria"],
    links: [
      { href: "/meals", label: "Browse by meal" },
      { href: "/country/egypt", label: "Egyptian food guide" },
      { href: "/country/senegal", label: "Senegalese food guide" },
    ],
  },
  {
    slug: "eid-celebration",
    title: "Eid celebration table",
    description:
      "Festive African Eid recipes: jollof and other rice plates, grilled meats, couscous, and sweets for a generous holiday table with make-ahead tips.",
    activeMonths: [3, 4, 5, 6],
    heroNote: "Batch sauces ahead; finish rice and grill the day of.",
    recipeSlugs: ["jollof-rice-nigeria", "suya", "couscous-morocco"],
    links: [
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
  },
  {
    slug: "christmas-african-feast",
    title: "Christmas African feast",
    description:
      "Plan a Christmas African feast with holiday stews, rice or swallow, braai-style mains, and make-ahead sides from Kenya, Nigeria, and Ethiopia.",
    activeMonths: [11, 12, 1],
    heroNote: "Plan one showpiece stew, one rice or swallow, and a make-ahead side.",
    recipeSlugs: [
      "doro-wat-ethiopia",
      "bobotie",
      "jollof-rice-nigeria",
      "beef-stew-ugali-kenya",
    ],
    links: [
      { href: "/ethiopian-recipes", label: "Ethiopian recipes" },
      { href: "/south-african-recipes", label: "South African recipes" },
      { href: "/kenyan-recipes", label: "Kenyan recipes" },
    ],
  },
  {
    slug: "independence-day-cookout",
    title: "Independence Day cookout",
    description:
      "Grill-forward African Independence Day menus: nyama choma, suya, braai sides, and fresh salads such as kachumbari or chakalaka for a holiday cookout.",
    activeMonths: [4, 5, 6, 7, 10],
    heroNote: "Marinate early; serve with kachumbari, chakalaka, or greens.",
    recipeSlugs: ["suya", "bunny-chow", "banku-and-tilapia-ghana"],
    links: [
      { href: "/guides/nyama-choma-vs-suya", label: "Nyama choma vs suya" },
      { href: "/fuel-saving-cooking", label: "Fuel-saving grill tips" },
    ],
  },
  {
    slug: "back-to-school-meal-prep",
    title: "Back-to-school meal prep",
    seoTitle: "Back-to-School African Meal Prep | LadhaQuest",
    description:
      "Batch-cook African meal prep for busy school weeks: stews, bean pots, and freezer-friendly dinners that reheat with rice, chapati, or quick ugali.",
    activeMonths: [8, 9],
    heroNote: "Cook once, reheat with rice, chapati, or quick ugali.",
    recipeSlugs: ["egusi-soup-nigeria", "beef-stew-ugali-kenya", "bobotie"],
    links: [
      { href: "/african-diaspora-recipes", label: "Diaspora meal prep" },
      { href: "/vegetarian-african-recipes", label: "Vegetarian options" },
    ],
  },
];

export function getSeasonalCollection(slug: string) {
  return SEASONAL_COLLECTIONS.find((c) => c.slug === slug) || null;
}

export function getActiveSeasonalCollections(date = new Date()) {
  const month = date.getMonth() + 1;
  return SEASONAL_COLLECTIONS.filter((c) => c.activeMonths.includes(month));
}
