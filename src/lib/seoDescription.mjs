/**
 * SERP description helpers. Bing flags descriptions that are too short;
 * Google typically shows ~150–160 characters. Keep copy specific and honest.
 */

export const META_DESC_MIN = 120;
export const META_DESC_MAX = 155;

/**
 * @param {string} text
 * @returns {string}
 */
export function cleanMetaText(text) {
  return String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
export function clipSeoDescription(text, max = META_DESC_MAX) {
  const clean = cleanMetaText(text);
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const cut = Math.max(sliced.lastIndexOf(". "), sliced.lastIndexOf(" "));
  return `${(cut > Math.floor(max * 0.4) ? sliced.slice(0, cut) : sliced).trim()}…`;
}

/**
 * Lengthen a thin description until it is useful in Bing/Google snippets.
 * @param {string} text
 * @param {string} [fallback]
 * @returns {string}
 */
export function ensureSeoDescription(text, fallback = "") {
  const base = cleanMetaText(text);
  const extra = cleanMetaText(fallback);
  if (base.length >= META_DESC_MIN) return clipSeoDescription(base);
  const merged = [base, extra].filter(Boolean).join(" ");
  if (merged.length >= META_DESC_MIN) return clipSeoDescription(merged);
  const padded = `${merged} Cook authentic African recipes with local names, pantry swaps, and step-by-step methods on LadhaQuest.`;
  return clipSeoDescription(padded);
}

/**
 * @param {{ name?: string, country?: string, summary?: string }} recipe
 * @returns {string}
 */
export function recipeSeoDescription(recipe) {
  const name = cleanMetaText(recipe?.name || "this dish");
  const country = cleanMetaText(recipe?.country || "Africa");
  const summary = cleanMetaText(recipe?.summary || "");
  const seed = summary || `${name} from ${country}`;
  return ensureSeoDescription(
    seed,
    `Cook ${name}, a ${country} dish, with ingredients, method, substitutions, and serving notes on LadhaQuest.`
  );
}
