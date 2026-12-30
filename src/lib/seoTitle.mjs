/** Search results cut titles off at about 60 characters. */
export const SEO_TITLE_MAX = 60;

const SITE_SUFFIX = "LadhaQuest";
const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();

function cutAtWord(text) {
  const sliced = text.slice(0, SEO_TITLE_MAX + 1);
  const space = sliced.lastIndexOf(" ");
  let out = space > 0 ? sliced.slice(0, space) : text.slice(0, SEO_TITLE_MAX);
  for (let prev = ""; prev !== out; ) {
    prev = out;
    out = out
      .replace(/[\s,:;.!?&|/(\u2013\u2014-]+$/, "")
      .replace(/\s+(and|or|with|the|a|an|to|for|of|in|on|from)$/i, "");
  }
  return out;
}

/**
 * Page title shared by the prerendered shells and the app.
 * Order: the hand-written title, "Name | LadhaQuest", the name alone, then the name cut between words.
 *
 * @param {string} name
 * @param {string|null} [custom] Hand-written title of at most 60 characters.
 * @returns {string}
 */
export function seoTitle(name, custom = "") {
  const own = tidy(custom);
  if (own && own.length <= SEO_TITLE_MAX) return own;
  const clean = tidy(own || name).replace(/\s*\|\s*LadhaQuest\s*$/i, "").trim();
  if (!clean) return SITE_SUFFIX;
  const branded = `${clean} | ${SITE_SUFFIX}`;
  if (branded.length <= SEO_TITLE_MAX) return branded;
  if (clean.length <= SEO_TITLE_MAX) return clean;
  return cutAtWord(clean);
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
