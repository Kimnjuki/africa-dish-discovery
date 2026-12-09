/**
 * Hreflang helpers (R2-3 / T-D1).
 *
 * Full fr/ar/pt localisation is still OPS/editorial. Until translated routes ship,
 * every indexable page emits `en` + `x-default` pointing at the canonical URL so
 * crawlers have a stable language signal and the tag surface is ready to extend.
 */

export const SITE_ORIGIN = "https://www.ladhaquest.com";

/**
 * Locales with live *content* route trees for SEO hreflang.
 * UI chrome also supports sw/yo/ha/zu/am via LanguageSwitcher (R5-4) but those
 * are not separate crawlable URL trees yet — do not emit them as hreflang.
 * Expand when /fr /ar /pt (and later African-language) content ships.
 */
export const LIVE_HREFLANG_LOCALES = ["en"] as const;

export type HreflangLocale = (typeof LIVE_HREFLANG_LOCALES)[number] | "x-default";

export type HreflangAlternate = {
  hreflang: HreflangLocale;
  href: string;
};

/** Build en + x-default alternates for a canonical absolute or path URL. */
export function buildHreflangAlternates(canonical?: string | null): HreflangAlternate[] {
  const raw = String(canonical || "").trim();
  if (!raw) return [];
  let href: string;
  try {
    href = raw.startsWith("http")
      ? new URL(raw).toString().replace(/\/$/, "") || SITE_ORIGIN
      : new URL(raw.startsWith("/") ? raw : `/${raw}`, SITE_ORIGIN).toString().replace(/\/$/, "") ||
        SITE_ORIGIN;
  } catch {
    return [];
  }
  return [
    { hreflang: "en", href },
    { hreflang: "x-default", href },
  ];
}
