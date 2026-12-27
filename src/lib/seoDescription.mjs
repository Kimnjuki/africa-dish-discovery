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
  const sliced = clean.slice(0, max);
  const sentenceCut = sliced.lastIndexOf(". ");
  const wordCut = sliced.lastIndexOf(" ");
  const cut = sentenceCut >= Math.floor(max * 0.55) ? sentenceCut : wordCut;
  return (cut > Math.floor(max * 0.4) ? sliced.slice(0, cut) : sliced)
    .trim()
    .replace(/[,:;]+$/g, "")
    .replace(/\s+(and|or|with|the|a|an|to|for|of)$/i, "")
    .trim();
}

/**
 * @param {string} text
 * @returns {string}
 */
function asSentence(text) {
  const clean = cleanMetaText(text);
  if (!clean) return "";
  return /[.!?…]$/.test(clean) ? clean : `${clean}.`;
}

/**
 * Clip to whole sentences when possible; otherwise end on a word with an ellipsis
 * so snippets never stop mid-phrase without punctuation.
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
function clipToSentences(text, max = META_DESC_MAX) {
  const clean = cleanMetaText(text);
  if (clean.length <= max) return clean;
  const sentences = clean.match(/[^.!?…]+[.!?…]+(?=\s|$)/g) || [];
  let out = "";
  for (const sentence of sentences) {
    const next = `${out} ${sentence.trim()}`.trim();
    if (next.length > max) break;
    out = next;
  }
  if (out.length >= Math.floor(max * 0.55)) return out;
  return `${clipSeoDescription(clean, max - 1).replace(/[.,:;—–-]+$/g, "").trim()}…`;
}

/**
 * Build a snippet from ordered sentences: the primary text first, then the
 * shortest extras needed to reach META_DESC_MIN without exceeding META_DESC_MAX.
 * Idempotent: feeding the output back in returns the same string.
 * @param {string[]} parts
 * @returns {string}
 */
export function composeSeoDescription(parts) {
  const [primary, ...extras] = parts.map(asSentence).filter(Boolean);
  if (!primary) return "";
  let out = clipToSentences(primary);
  if (out.length >= META_DESC_MIN) return out;
  for (const extra of extras) {
    const have = out.toLowerCase();
    const words = extra.toLowerCase().match(/[a-z]{4,}/g) || [];
    if (have.includes(extra.toLowerCase()) || (words.length && words.every((w) => have.includes(w)))) {
      continue;
    }
    const next = `${out} ${extra}`;
    if (next.length > META_DESC_MAX) continue;
    out = next;
    if (out.length >= META_DESC_MIN) break;
  }
  return out;
}

/**
 * Lengthen a thin description until it is useful in Bing/Google snippets.
 * @param {string} text
 * @param {string} [fallback]
 * @returns {string}
 */
export function ensureSeoDescription(text, fallback = "") {
  return composeSeoDescription([
    text,
    fallback,
    "Ingredients, method, and serving tips.",
    "Step-by-step method.",
  ]);
}

/**
 * Remove filler that older builds appended to recipe summaries
 * ("{name} from {country} with ingredients, method, …"), including clipped
 * and doubled copies, so re-running the shell patchers cannot stack it again.
 * @param {string} summary
 * @param {string} name
 * @returns {string}
 */
export function stripRecipeDescriptionFiller(summary, name) {
  let s = cleanMetaText(summary)
    .replace(/\s*Ingredients, method, substitutions, and serving notes\.?/gi, "")
    .trim();
  const dish = cleanMetaText(name).toLowerCase();
  if (dish.length >= 3) {
    const lower = s.toLowerCase();
    let idx = lower.indexOf(dish, 12);
    while (idx > 0) {
      const before = s.slice(0, idx);
      const after = s.slice(idx + dish.length);
      const appended = /^(?:\s*$|\s+from\b|\s+[—–-]\s)/i.test(after);
      if (appended && !/how to (?:make|cook)\s*$/i.test(before)) {
        s = before.replace(/[\s,;:—–-]+$/g, "").trim();
        break;
      }
      idx = lower.indexOf(dish, idx + dish.length);
    }
  }
  return s;
}

/**
 * @param {{ name?: string, country?: string, summary?: string }} recipe
 * @returns {string}
 */
export function recipeSeoDescription(recipe) {
  const name = cleanMetaText(recipe?.name || "this dish");
  const country = cleanMetaText(recipe?.country || "");
  const from = country && country !== "Africa" ? ` from ${country}` : "";
  const summary = stripRecipeDescriptionFiller(recipe?.summary || "", name);
  return composeSeoDescription([
    summary || `${name} is a traditional dish${from}.`,
    `How to make ${name}${from}: ingredients, step-by-step method, and serving tips.`,
    `How to make ${name}: ingredients, method, and serving tips.`,
    "Ingredients, method, and serving tips.",
    "Step-by-step method.",
  ]);
}
