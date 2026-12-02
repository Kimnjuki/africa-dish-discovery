/**
 * Build schema.org VideoObject for Recipe.video — only from a real video URL.
 * Never invent embeds for SEO.
 */

/**
 * @param {string} url
 * @returns {string | null}
 */
export function toVideoEmbedUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace("/", "").split("?")[0];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * YouTube poster when available; otherwise fall back to recipe image / site OG.
 * @param {string} videoUrl
 * @param {string | null | undefined} fallbackImage
 */
export function videoThumbnailUrl(videoUrl, fallbackImage) {
  try {
    const u = new URL(videoUrl);
    let id = null;
    if (u.hostname.includes("youtube.com")) id = u.searchParams.get("v");
    if (u.hostname === "youtu.be") id = u.pathname.replace("/", "").split("?")[0];
    if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  } catch {
    /* ignore */
  }
  return fallbackImage || "https://www.ladhaquest.com/og-image.jpg";
}

/**
 * @param {{
 *   videoUrl?: string | null,
 *   recipeName: string,
 *   description?: string | null,
 *   uploadDate?: string | null,
 *   thumbnailFallback?: string | null,
 * }} opts
 * @returns {Record<string, unknown> | undefined}
 */
export function buildRecipeVideoObject(opts) {
  const videoUrl = String(opts.videoUrl || "").trim();
  if (!videoUrl) return undefined;

  const embedUrl = toVideoEmbedUrl(videoUrl);
  const uploadDate = opts.uploadDate
    ? String(opts.uploadDate).slice(0, 10)
    : undefined;

  return {
    "@type": "VideoObject",
    name: `${opts.recipeName} — how to cook`,
    description:
      opts.description ||
      `Watch how to cook ${opts.recipeName} on LadhaQuest.`,
    contentUrl: videoUrl,
    ...(embedUrl ? { embedUrl } : {}),
    thumbnailUrl: videoThumbnailUrl(videoUrl, opts.thumbnailFallback),
    ...(uploadDate ? { uploadDate } : {}),
  };
}
