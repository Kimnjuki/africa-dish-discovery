export type FuelMethod = {
  id: string;
  label: string;
  blurb: string;
  tips: string[];
};

export const FUEL_METHODS: FuelMethod[] = [
  {
    id: "retained-heat",
    label: "Retained-heat / haybox",
    blurb: "Bring food to a boil, then finish in insulation to cut fuel use dramatically.",
    tips: [
      "Use a tight lid and nest the pot in blankets, a cooler, or a dedicated haybox.",
      "Best for beans, rice, stews, and grains that need simmer time.",
      "Bring to a full boil for several minutes before insulating.",
    ],
  },
  {
    id: "pressure",
    label: "Pressure cooking",
    blurb: "Shortens bean and tough-cut cook times so charcoal or gas lasts longer.",
    tips: [
      "Soak beans when possible; follow cooker liquid minimums.",
      "Natural release for stews keeps texture intact.",
    ],
  },
  {
    id: "solar",
    label: "Solar cooking",
    blurb: "Sunny-day cooking with box or panel cookers for low-fuel households.",
    tips: [
      "Dark thin pots absorb heat faster.",
      "Plan lunch dishes that can sit 2–4 hours in good sun.",
    ],
  },
  {
    id: "one-pot",
    label: "One-pot & no-cook",
    blurb: "Fewer burners, less fuel — and salads or soaked grains when you must skip fire.",
    tips: [
      "Batch pepper bases once, then reheat portions.",
      "Pair cold salads with leftover grilled meat.",
    ],
  },
  {
    id: "charcoal-efficient",
    label: "Efficient charcoal & wood",
    blurb: "Manage airflow and pot size so every coal counts.",
    tips: [
      "Match pot diameter to heat source; lid on whenever possible.",
      "Bank coals for grilling after stews finish.",
    ],
  },
];

export const FUEL_SAVER_RECIPES = [
  { slug: "jollof-rice-nigeria", label: "Jollof rice (one-pot)", method: "one-pot" },
  { slug: "beef-stew-ugali-kenya", label: "Beef stew (pressure-friendly)", method: "pressure" },
  { slug: "egusi-soup-nigeria", label: "Egusi soup (retained-heat finish)", method: "retained-heat" },
  { slug: "chicken-yassa-senegal", label: "Chicken yassa", method: "charcoal-efficient" },
];
