/**
 * Absolute recipe images for JSON-LD / Google Recipe Gallery.
 * Shared by RecipeSchema (via TS wrapper) and prerender-seo.mjs.
 *
 * Google requires Recipe.image URLs to be crawlable AND indexable.
 * Two hosts fail that test even when the JSON-LD key is present:
 *   - Wikimedia / Wikipedia CDNs 403 Googlebot
 *   - Supabase public objects send `X-Robots-Tag: none` (noindex)
 * GSC then reports "Missing field image".
 *
 * Those sources are rewritten to same-origin /media/ URLs that nginx
 * proxies without the noindex header. Other Googlebot-blocked publisher
 * hosts still fall back to the site og-image.
 */

const SITE = "https://www.ladhaquest.com";
const FALLBACK = `${SITE}/og-image.jpg`;

/** Hosts Googlebot cannot reliably fetch for rich-result validation. */
const BLOCKED_IMAGE_HOSTS = [
  "wikimedia.org",
  "wikipedia.org",
  "goodfoodonbadplates.wordpress.com",
  "thespruceeats.com",
  "foodandwine.com",
  "internationalcuisine.com",
  "burkinamedia.com",
];

/** Supabase projects whose public recipe objects we re-serve on-site. */
const SUPABASE_MEDIA_PROJECTS = new Set([
  "qfctezxqcomhrasrsvjg",
  "mgjsolrcjxmtktlhehpz",
]);

/**
 * @param {string} hostname
 */
function isBlockedImageHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  return BLOCKED_IMAGE_HOSTS.some((b) => h === b || h.endsWith(`.${b}`));
}

/**
 * @param {string} path
 */
function isSafeMediaPath(path) {
  const p = String(path || "");
  return Boolean(p) && !p.includes("..") && !p.includes("\\") && !p.startsWith("/");
}

/**
 * Supabase image transforms (`/render/image/`) 403 Googlebot.
 * Prefer the public object URL which returns 200 image/jpeg.
 * @param {URL} u
 * @returns {URL}
 */
function normalizeSupabaseImageUrl(u) {
  if (!u.pathname.includes("/storage/v1/")) return u;
  const next = new URL(u.toString());
  if (next.pathname.includes("/storage/v1/render/image/public/")) {
    next.pathname = next.pathname.replace(
      "/storage/v1/render/image/public/",
      "/storage/v1/object/public/"
    );
    // Transform query params are meaningless on object/public.
    next.search = "";
  }
  return next;
}

/**
 * Rewrite noindex / Googlebot-blocked image CDNs to same-origin /media/ URLs.
 * @param {URL} u
 * @param {string} siteOrigin
 * @returns {string|null}
 */
function toSameOriginSchemaImage(u, siteOrigin) {
  const originHost = (() => {
    try {
      return new URL(siteOrigin).hostname;
    } catch {
      return "www.ladhaquest.com";
    }
  })();

  if (u.hostname === originHost && u.pathname.startsWith("/media/")) {
    const path = u.pathname.replace(/\/{2,}/g, "/");
    if (path.includes("..")) return null;
    return `${siteOrigin}${path}`;
  }

  if (u.hostname.endsWith(".supabase.co")) {
    const project = u.hostname.slice(0, -".supabase.co".length);
    const prefix = "/storage/v1/object/public/";
    if (SUPABASE_MEDIA_PROJECTS.has(project) && u.pathname.startsWith(prefix)) {
      const rest = u.pathname.slice(prefix.length);
      if (isSafeMediaPath(rest)) {
        return `${siteOrigin}/media/sb/${project}/${rest}`;
      }
    }
  }

  if (u.hostname === "thumb.wikimedia.org" || u.hostname === "upload.wikimedia.org") {
    const kind = u.hostname.startsWith("upload.") ? "upload" : "thumb";
    const rest = u.pathname.replace(/^\/+/, "");
    if (isSafeMediaPath(rest)) {
      return `${siteOrigin}/media/wm/${kind}/${rest}`;
    }
  }

  return null;
}

/**
 * @param {string|null|undefined} url
 * @param {string} [siteOrigin]
 */
export function toAbsoluteImageUrl(url, siteOrigin = SITE) {
  const fallback = `${siteOrigin}/og-image.jpg`;
  if (!url) return fallback;
  const raw = String(url).trim();
  if (!raw || raw === "/placeholder.svg" || raw.endsWith("/placeholder.svg")) {
    return fallback;
  }
  try {
    let u = new URL(raw, siteOrigin);
    u = normalizeSupabaseImageUrl(u);
    const proxied = toSameOriginSchemaImage(u, siteOrigin);
    if (proxied) return proxied;
    if (isBlockedImageHost(u.hostname)) return fallback;
    if (u.hostname.endsWith(".supabase.co")) return fallback;
    return u.toString();
  } catch {
    return fallback;
  }
}

/**
 * Build a Gallery-friendly image list: absolute URLs Googlebot can fetch.
 * Unsplash keeps multi-size crops; proxied / Supabase uses a single public URL.
 * Always ends with at least one working URL.
 * @param {string|null|undefined} url
 * @param {string} [siteOrigin]
 * @returns {string[]}
 */
export function recipeSchemaImageList(url, siteOrigin = SITE) {
  const fallback = `${siteOrigin}/og-image.jpg`;
  const absolute = toAbsoluteImageUrl(url, siteOrigin);

  try {
    const u = new URL(absolute);

    if (u.hostname.includes("unsplash.com")) {
      const widths = [1200, 800, 400];
      return widths.map((w) => {
        const clean = new URL(`${u.origin}${u.pathname}`);
        clean.searchParams.set("w", String(w));
        clean.searchParams.set("q", "75");
        clean.searchParams.set("auto", "format");
        clean.searchParams.set("fit", "crop");
        return clean.toString();
      });
    }

    // Same-origin proxy or leftover public object — one stable crawlable URL.
    if (
      u.pathname.startsWith("/media/") ||
      u.pathname.includes("/storage/v1/object/public/")
    ) {
      const primary = `${u.origin}${u.pathname}`;
      return primary === fallback ? [fallback] : [primary, fallback];
    }
  } catch {
    /* fall through */
  }

  if (absolute === fallback) return [fallback];
  return [absolute, fallback];
}

export { SITE as RECIPE_SCHEMA_SITE, FALLBACK as RECIPE_IMAGE_FALLBACK };
