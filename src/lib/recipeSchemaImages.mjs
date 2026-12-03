/**
 * Absolute recipe images for JSON-LD / Google Recipe Gallery.
 * Shared by RecipeSchema (via TS wrapper) and prerender-seo.mjs.
 */

const SITE = "https://www.ladhaquest.com";
const FALLBACK = `${SITE}/og-image.jpg`;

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
    return new URL(raw, siteOrigin).toString();
  } catch {
    return fallback;
  }
}

/**
 * Build a Gallery-friendly image list: absolute URLs + multi-aspect variants.
 * Google Recipe Gallery prefers 1x1 / 4x3 / 16x9 candidates for richer CTR.
 * @param {string|null|undefined} url
 * @param {string} [siteOrigin]
 * @returns {string[]}
 */
export function recipeSchemaImageList(url, siteOrigin = SITE) {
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
    // Supabase Storage image transformation → multi-aspect crops for Gallery.
    if (
      u.pathname.includes("/storage/v1/object/public/") ||
      u.pathname.includes("/storage/v1/render/image/public/")
    ) {
      const publicPath = u.pathname.replace(
        "/storage/v1/object/public/",
        "/storage/v1/render/image/public/"
      );
      const base = `${u.origin}${publicPath}`;
      const crops = [
        { width: 1200, height: 1200 }, // 1:1
        { width: 1200, height: 900 }, // 4:3
        { width: 1200, height: 675 }, // 16:9
      ];
      return crops.map(({ width, height }) => {
        const out = new URL(base);
        out.searchParams.set("width", String(width));
        out.searchParams.set("height", String(height));
        out.searchParams.set("resize", "cover");
        out.searchParams.set("quality", "75");
        return out.toString();
      });
    }
  } catch {
    /* fall through */
  }
  return [absolute];
}

export { SITE as RECIPE_SCHEMA_SITE, FALLBACK as RECIPE_IMAGE_FALLBACK };
