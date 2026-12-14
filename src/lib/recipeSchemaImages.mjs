/**
 * Absolute recipe images for JSON-LD / Google Recipe Gallery.
 * Shared by RecipeSchema (via TS wrapper) and prerender-seo.mjs.
 *
 * Googlebot must be able to fetch every Recipe.image URL. Hosts that 403
 * Googlebot (Wikimedia uploads, Supabase image transforms) are treated as
 * missing and replaced with the site og-image fallback — otherwise GSC
 * reports "Missing field image" even when the JSON-LD key is present.
 */

const SITE = "https://www.ladhaquest.com";
const FALLBACK = `${SITE}/og-image.jpg`;

/** Hosts Googlebot cannot reliably fetch for rich-result validation. */
const BLOCKED_IMAGE_HOSTS = [
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "wikipedia.org",
];

/**
 * @param {string} hostname
 */
function isBlockedImageHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  return BLOCKED_IMAGE_HOSTS.some((b) => h === b || h.endsWith(`.${b}`));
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
    if (isBlockedImageHost(u.hostname)) return fallback;
    return u.toString();
  } catch {
    return fallback;
  }
}

/**
 * Build a Gallery-friendly image list: absolute URLs Googlebot can fetch.
 * Unsplash keeps multi-size crops; Supabase uses a single public object URL
 * (render transforms 403 bots). Always ends with at least one working URL.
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

    // Supabase public object — one stable URL Googlebot can fetch (200 JPEG).
    if (u.pathname.includes("/storage/v1/object/public/")) {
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
