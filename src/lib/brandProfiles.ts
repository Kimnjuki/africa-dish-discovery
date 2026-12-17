/**
 * Brand entity profiles for Organization sameAs and footer social links.
 * Only real public profiles — never invent handles.
 *
 * Set via Vite env (comma-separated URLs), or fall back to owned brand pages.
 */

const SITE = "https://www.ladhaquest.com";

/** Owned pages that reinforce the LadhaQuest entity until social handles are claimed. */
const OWNED_ENTITY_URLS = [`${SITE}/about`, `${SITE}/press`] as const;

function parseUrlList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => {
      try {
        const u = new URL(s);
        return u.protocol === "https:";
      } catch {
        return false;
      }
    });
}

/** Public profiles for schema.org Organization.sameAs */
export function brandSameAs(): string[] {
  const fromEnv = parseUrlList(
    typeof import.meta !== "undefined"
      ? (import.meta as { env?: { VITE_BRAND_SAME_AS?: string } }).env?.VITE_BRAND_SAME_AS
      : undefined
  );
  const merged = [...fromEnv, ...OWNED_ENTITY_URLS];
  return [...new Set(merged)];
}

export const BRAND = {
  name: "LadhaQuest",
  alternateName: "Ladha Quest",
  url: SITE,
  description:
    "Pan-African cooking companion: verified recipes from all 54 countries, pantry matching, and AI meal planning.",
  email: "hello@ladhaquest.com",
  /** City/country only — no invented street or registration number. */
  location: {
    locality: "Nairobi",
    country: "Kenya",
    countryCode: "KE",
  },
} as const;
