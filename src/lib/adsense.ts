/**
 * Google AdSense helpers.
 * - Client script is also in index.html for site verification.
 * - Manual ad units only push when marketing consent is on and the page is allowed.
 * - Without marketing consent we request non-personalized ads (NPA).
 */

import { isCulturalNotePath } from "@/lib/culturalNotePages.mjs";

const COOKIE_PREFERENCES_KEY = "ladhaquest_cookie_preferences";
const SCRIPT_ID = "lq-adsense-script";

/** Public publisher client (safe to ship in HTML). Override with VITE_ADSENSE_CLIENT. */
export const DEFAULT_ADSENSE_CLIENT = "ca-pub-1213461321881454";
export const DEFAULT_ADSENSE_PUBLISHER_ID = "pub-1213461321881454";

export function getAdSenseClient(): string | null {
  const raw =
    typeof import.meta !== "undefined"
      ? (import.meta as { env?: { VITE_ADSENSE_CLIENT?: string } }).env?.VITE_ADSENSE_CLIENT
      : undefined;
  const client = String(raw || DEFAULT_ADSENSE_CLIENT).trim();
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
  if (isCulturalNotePath(p)) return true;
  return false;
}

function ensureAdSenseScript(client: string): void {
  if (document.querySelector(`script[src*="adsbygoogle.js"][src*="${client}"]`)) {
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

/**
 * Keep the AdSense client script available for verification.
 * Toggle personalized vs non-personalized based on marketing consent.
 */
export function syncAdSenseConsent(marketingEnabled: boolean): void {
  const client = getAdSenseClient();
  if (!client) return;
  if (isCulturalNotePath(window.location.pathname)) return;
  ensureAdSenseScript(client);
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    w.adsbygoogle = w.adsbygoogle || [];
    // 1 = non-personalized when marketing declined / not yet chosen
    w.adsbygoogle.requestNonPersonalizedAds = marketingEnabled ? 0 : 1;
  } catch {
    /* ignore */
  }
}

/** Pause and hide Auto ads when the AdSense script was already loaded before this page opened. */
export function suppressAds(): () => void {
  const w = window as unknown as { adsbygoogle?: { pauseAdRequests?: number } };
  const style = document.createElement("style");
  style.textContent = "ins.adsbygoogle,.google-auto-placed{display:none!important}";
  document.head.appendChild(style);
  const set = (v: number) => {
    try {
      if (w.adsbygoogle) w.adsbygoogle.pauseAdRequests = v;
    } catch {
      /* ignore */
    }
  };
  set(1);
  return () => {
    style.remove();
    set(0);
  };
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
