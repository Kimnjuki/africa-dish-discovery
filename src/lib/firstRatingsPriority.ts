/**
 * Priority unrated recipes from Google Search Console
 * “Missing field aggregateRating” samples — cook these first for real reviews.
 */
export const FIRST_RATINGS_PRIORITY_SLUGS = [
  "fried-maize-uganda",
  "vindaye-poisson-mauritius",
  "vinkubala-zambia",
  "urojo-tanzania",
  "umkhupha-eswatini",
  "potbrood-namibia",
  "omugoyo-uganda",
  "omajowa-namibia",
  "ogiri-nigeria",
  "obushera-uganda",
  "ndiwo-yamasamba-malawi",
  "moroho-oa-lesotho-lesotho",
  "mpunga-ndi-nsomba-malawi",
  "momoni-ghana",
  "malakwang-uganda",
  "lumanda-zambia",
  "lengangale-botswana",
  "ladob-sale-seychelles",
  "koko-ya-setswana-botswana",
  "katapa-zambia",
  "kapenta-ne-sadza-zimbabwe",
  "kabelo-uganda",
  "egusi-soup-ng",
  "banku-and-tilapia-ghana",
  "pepe-soup-nigeria",
  "mahamri-kenya",
  "dovi-zimbabwe",
  "check-rice-liberia",
] as const;

export const FIRST_RATINGS_SITE = "https://www.ladhaquest.com";

export const OPEN_REVIEW_FORM_KEY = "ladhaquest_open_review_form";
export const RATE_NUDGE_DISMISS_PREFIX = "ladhaquest_rate_nudge_dismissed:";

export type PriorityRecipeRef = {
  slug: string;
  name?: string | null;
  country?: string | null;
  id?: string;
  rated?: boolean;
  average?: number;
  reviewCount?: number;
};

export function buildTesterInviteEmail(recipes: PriorityRecipeRef[]): {
  subject: string;
  body: string;
  mailto: string;
} {
  const unrated = recipes.filter((r) => !r.rated);
  const lines = (unrated.length ? unrated : recipes).slice(0, 12).map((r, i) => {
    const label = [r.name || r.slug, r.country].filter(Boolean).join(" — ");
    return `${i + 1}. ${label}\n   ${FIRST_RATINGS_SITE}/recipe/${r.slug}#reviews`;
  });

  const subject = "Help LadhaQuest: cook & rate a few African recipes";
  const body = [
    "Hi,",
    "",
    "We're collecting the first honest “I made this” ratings on LadhaQuest.",
    "Please only rate dishes you actually cook — we never invent scores.",
    "",
    "How to help:",
    "1. Sign in at https://www.ladhaquest.com/auth",
    "2. Cook one of the recipes below",
    "3. On the recipe page, tap “I made this” and leave a star rating (photo optional)",
    "",
    "Priority recipes:",
    ...lines,
    "",
    "Thank you — real cook feedback unlocks recipe stars in Google and helps the next cook.",
    "",
    "— LadhaQuest",
  ].join("\n");

  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailto };
}

export function buildWhatsAppInvite(recipes: PriorityRecipeRef[]): string {
  const unrated = recipes.filter((r) => !r.rated).slice(0, 5);
  const links = unrated
    .map((r) => `• ${r.name || r.slug}: ${FIRST_RATINGS_SITE}/recipe/${r.slug}#reviews`)
    .join("\n");
  return [
    "Help LadhaQuest earn its first real recipe ratings (no fake stars).",
    "Sign in, cook, then tap “I made this”:",
    links,
  ].join("\n");
}
