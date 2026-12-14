/**
 * Consent-gated Google AdSense loader.
 * Ads never load unless:
 *  1) VITE_ADSENSE_CLIENT (ca-pub-…) is configured
 *  2) Cookie preferences.marketing === true
 *  3) The page is allowed to show ads (content pages, not legal/auth/admin)
 */

const COOKIE_PREFERENCES_KEY = "ladhaquest_cookie_preferences";
const SCRIPT_ID = "lq-adsense-script";

export function getAdSenseClient(): string | null {
  const raw =
    typeof import.meta !== "undefined"
      ? (import.meta as { env?: { VITE_ADSENSE_CLIENT?: string } }).env?.VITE_ADSENSE_CLIENT
      : undefined;
  const client = String(raw || "").trim();
  if (!/^ca-pub-\d{10,20}$/i.test(client)) return null;
  return client;
}

export function hasMarketingConsent(): boolean {
  try {
    const raw = localStorage.getItem(COOKIE_PREFERENCES_KEY);
    if (!raw) return false;
    const prefs = JSON.parse(raw) as { marketing?: boolean };
    return prefs.marketing === true;
  } catch {
    return false;
  }
}

/** Paths where ads must never appear (policy + UX). */
export function isAdBlockedPath(pathname: string): boolean {
  const p = (pathname || "/").replace(/\/+$/, "") || "/";
  const blocked = [
    "/auth",
    "/privacy-policy",
    "/terms-of-service",
    "/cookies",
    "/contact",
    "/download-my-data",
    "/admin",
    "/editorial-review",
    "/recipe-uploader",
    "/image-verification",
    "/image-scraper",
  ];
  if (blocked.includes(p)) return true;
  if (p.startsWith("/admin/")) return true;
  if (p.startsWith("/auth/")) return true;
  return false;
}

export function syncAdSenseConsent(marketingEnabled: boolean): void {
  const client = getAdSenseClient();
  if (!client || !marketingEnabled) {
    const el = document.getElementById(SCRIPT_ID);
    if (el) el.remove();
    return;
  }
  if (document.getElementById(SCRIPT_ID)) return;
  const s = document.createElement("script");
  s.id = SCRIPT_ID;
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);
}

export function pushAdSlot(): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    w.adsbygoogle = w.adsbygoogle || [];
    w.adsbygoogle.push({});
  } catch {
    /* ignore */
  }
}
