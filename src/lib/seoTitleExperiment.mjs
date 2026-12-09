/**
 * Stable SERP title experiment bucketing (R1-1 / T-B1).
 *
 * Wave 1 overrides in recipeSeoOverrides.mjs shipped to 100% of listed slugs
 * (no holdout) so striking-distance pages could recover CTR immediately.
 *
 * Wave 2+ should register new override slugs here and call
 * `isSeoTitleTreatment(slug)` before applying the rewrite, so ~50% stay on
 * the default title for a 28-day GSC CTR comparison.
 */

export const SEO_TITLE_EXPERIMENT_ID = "serp-title-wave2";

/** @type {Set<string>} */
export const SEO_TITLE_WAVE2_SLUGS = new Set([
  "egusi-soup-nigeria",
  "jollof-rice-nigeria",
  "bobotie-south-africa",
  "doro-wat-ethiopia",
  "thieboudienne",
  "waakye-ghana",
  "akara-nigeria",
  "banga-soup-nigeria",
  "pepper-soup-nigeria",
  "fufu-drc",
  "attieke-ci",
  "moi-moi-nigeria",
]);

/**
 * Deterministic 0..1 score from slug (FNV-1a 32-bit).
 * @param {string} slug
 */
export function seoTitleBucketScore(slug) {
  const s = String(slug || "");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * @param {string} slug
 * @param {{ holdoutRate?: number }} [opts] holdoutRate = share that keep DEFAULT title (0.5 = 50/50)
 */
export function isSeoTitleTreatment(slug, opts = {}) {
  const holdoutRate = typeof opts.holdoutRate === "number" ? opts.holdoutRate : 0.5;
  if (!slug || !SEO_TITLE_WAVE2_SLUGS.has(slug)) return true;
  return seoTitleBucketScore(slug) >= holdoutRate;
}

/**
 * @param {string} slug
 * @returns {"treatment"|"holdout"|"not_in_experiment"}
 */
export function seoTitleArm(slug) {
  if (!slug || !SEO_TITLE_WAVE2_SLUGS.has(slug)) return "not_in_experiment";
  return isSeoTitleTreatment(slug) ? "treatment" : "holdout";
}
