/**
 * First seasonal challenges for Passport / R3-1.
 * Progress is tracked client-side via passport stamps + optional user_challenges rows.
 */

export type SeasonalChallenge = {
  id: string;
  slug: string;
  title: string;
  description: string;
  badgeLabel: string;
  /** ISO date strings */
  startDate: string;
  endDate: string;
  goalCount: number;
  regionHint?: string;
  featuredSlugs: string[];
  howto: string[];
};

export const SEASONAL_CHALLENGES: SeasonalChallenge[] = [
  {
    id: "west-africa-staples-2026-q1",
    slug: "west-africa-staples",
    title: "West Africa Staples Challenge",
    description:
      "Cook three West African staples before the season ends — jollof, a swallow-and-soup pairing, and a bean or peanut dish. Earn a passport stamp each time you finish Cook Mode.",
    badgeLabel: "West Africa Starter",
    startDate: "2025-12-01",
    endDate: "2027-06-30",
    goalCount: 3,
    regionHint: "West Africa",
    featuredSlugs: [
      "jollof-rice-nigeria",
      "egusi-soup-nigeria",
      "waakye-ghana",
      "chicken-yassa-senegal",
      "moi-moi-nigeria",
    ],
    howto: [
      "Open a featured recipe and tap Start cooking.",
      "Finish the steps in Cook Mode while signed in.",
      "Collect stamps on your Passport — three West African stamps completes this challenge.",
    ],
  },
  {
    id: "east-africa-comfort-2026-q1",
    slug: "east-africa-comfort",
    title: "East Africa Comfort Challenge",
    description:
      "Cook two East African comfort dishes — a pilau or ugali meal plus a coastal or highland classic — and stamp your passport.",
    badgeLabel: "East Africa Comfort",
    startDate: "2025-12-01",
    endDate: "2027-06-30",
    goalCount: 2,
    regionHint: "East Africa",
    featuredSlugs: ["pilau-kenya", "urojo-tanzania", "mahamri-kenya", "doro-wat-ethiopia"],
    howto: [
      "Pick a featured East African recipe.",
      "Complete Cook Mode to earn a stamp.",
      "Two stamps from this list unlock the comfort badge.",
    ],
  },
  {
    id: "north-africa-tagine-table-2026",
    slug: "north-africa-tagine-table",
    title: "North Africa Tagine Table",
    description:
      "Cook two North African classics — a stew or couscous meal plus a bread or salad side — and stamp your passport.",
    badgeLabel: "North Africa Table",
    startDate: "2026-04-01",
    endDate: "2027-12-31",
    goalCount: 2,
    regionHint: "North Africa",
    featuredSlugs: ["koshari", "zaalouk-morocco", "ful-bil-tamatem", "lben-morocco"],
    howto: [
      "Open a featured North African recipe.",
      "Finish Cook Mode while signed in to earn a stamp.",
      "Two stamps from this list unlock the badge.",
    ],
  },
];

export function getActiveChallenges(now = new Date()): SeasonalChallenge[] {
  const t = now.getTime();
  return SEASONAL_CHALLENGES.filter((c) => {
    const start = Date.parse(c.startDate);
    const end = Date.parse(c.endDate);
    return Number.isFinite(start) && Number.isFinite(end) && t >= start && t <= end;
  });
}

export function getChallengeBySlug(slug: string): SeasonalChallenge | undefined {
  return SEASONAL_CHALLENGES.find((c) => c.slug === slug);
}
