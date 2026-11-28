export type SeasonalCollection = {
  slug: string;
  title: string;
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
      "Light soups, dates-friendly plates, and shareable African dishes for breaking the fast.",
    activeMonths: [2, 3, 4],
    heroNote: "Favor soups, grilled meats, and gentle spices after a long day.",
    recipeSlugs: ["chicken-yassa-senegal", "egyptian-koshari", "pepper-soup"],
    links: [
      { href: "/meals", label: "Browse by meal" },
      { href: "/country/egypt", label: "Egyptian food guide" },
      { href: "/country/senegal", label: "Senegalese food guide" },
    ],
  },
  {
    slug: "eid-celebration",
    title: "Eid celebration table",
    description: "Festive rice, grilled meats, and sweets for Eid gatherings.",
    activeMonths: [3, 4, 5, 6],
    heroNote: "Batch sauces ahead; finish rice and grill the day of.",
    recipeSlugs: ["jollof-rice-nigeria", "suya-nigeria", "couscous-morocco"],
    links: [
      { href: "/nigerian-recipes", label: "Nigerian recipes" },
      { href: "/west-african-recipes", label: "West African recipes" },
    ],
  },
  {
    slug: "christmas-african-feast",
    title: "Christmas African feast",
    description: "Holiday classics from Kenya, South Africa, Nigeria, and beyond.",
    activeMonths: [11, 12, 1],
    heroNote: "Plan one showpiece stew, one rice or swallow, and a make-ahead side.",
    recipeSlugs: [
      "doro-wat-ethiopia",
      "bobotie-south-africa",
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
    description: "Grill-forward menus — nyama choma, suya, braai sides — for national holidays.",
    activeMonths: [4, 5, 6, 7, 10],
    heroNote: "Marinate early; serve with kachumbari, chakalaka, or greens.",
    recipeSlugs: ["suya-nigeria", "bunny-chow", "banku-and-tilapia-ghana"],
    links: [
      { href: "/guides/nyama-choma-vs-suya", label: "Nyama choma vs suya" },
      { href: "/fuel-saving-cooking", label: "Fuel-saving grill tips" },
    ],
  },
  {
    slug: "back-to-school-meal-prep",
    title: "Back-to-school meal prep",
    description: "Batch stews, bean pots, and freezer-friendly African dinners for busy weeks.",
    activeMonths: [8, 9],
    heroNote: "Cook once, reheat with rice, chapati, or quick ugali.",
    recipeSlugs: ["egusi-soup-nigeria", "beef-stew-ugali-kenya", "bobotie-south-africa"],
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
