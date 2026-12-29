/** Search results cut titles off at about 60 characters. */
export const SEO_TITLE_MAX = 60;

const SITE_SUFFIX = "LadhaQuest";

/**
 * Longest title that fits: "Name | Section | LadhaQuest", then "Name | LadhaQuest", then the name alone.
 * A name that is too long on its own is cut between words, never inside one.
 *
 * @param {string} name
 * @param {string} [section]
 * @returns {string}
 */
export function seoTitle(name, section = "") {
  const clean = String(name || "").replace(/\s+/g, " ").replace(/\s*\|\s*LadhaQuest\s*$/i, "").trim();
  if (!clean) return SITE_SUFFIX;
  const options = [
    ...(section ? [`${clean} | ${section} | ${SITE_SUFFIX}`] : []),
    `${clean} | ${SITE_SUFFIX}`,
    clean,
  ];
  const fit = options.find((title) => title.length <= SEO_TITLE_MAX);
  if (fit) return fit;
  // Prefer the part before a colon or dash when it still says what the page is about.
  const lead = clean.split(/:\s|\s[–—-]\s/)[0].trim();
  if (lead.length >= 20 && lead.length < clean.length) return seoTitle(lead, section);
  const sliced = clean.slice(0, SEO_TITLE_MAX + 1);
  return sliced
    .slice(0, sliced.lastIndexOf(" "))
    .replace(/[\s,:;–—-]+$/g, "")
    .replace(/\s+(and|or|with|the|a|an|to|for|of|in|from)$/i, "");
}

/**
 * The next `count` items after `index`, wrapping round, so every item in a list gets linked to equally.
 *
 * @template T
 * @param {T[]} list
 * @param {number} index
 * @param {number} count
 * @returns {T[]}
 */
export function nextInRotation(list, index, count) {
  const n = list.length;
  if (index < 0) return list.slice(0, count);
  return Array.from({ length: Math.min(count, Math.max(0, n - 1)) }, (_, i) => list[(index + 1 + i) % n]);
}
