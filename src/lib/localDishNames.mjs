/**
 * Local / diaspora dish-name helpers for SEO + UI.
 * Prefer dishes.original_name_native (+ optional aliases) over English-only titles.
 */

/**
 * @param {unknown} value
 * @returns {string[]}
 */
export function asNameList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v) => String(v ?? "").trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/[,;|/]/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Collect unique alternate names that differ from the primary English name.
 * @param {{
 *   name?: string|null,
 *   local_names?: unknown,
 *   original_name_native?: string|null,
 *   aliases?: unknown,
 * }} input
 * @returns {string[]}
 */
export function collectAlternateNames(input) {
  const primary = String(input?.name || "")
    .trim()
    .toLowerCase();
  const raw = [
    ...asNameList(input?.local_names),
    ...asNameList(input?.original_name_native),
    ...asNameList(input?.aliases),
  ];
  const out = [];
  const seen = new Set();
  for (const name of raw) {
    const key = name.toLowerCase();
    if (!key || key === primary || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/**
 * SERP-friendly title that surfaces the local/native name when useful.
 * @param {{
 *   name?: string|null,
 *   country?: string|null,
 *   localName?: string|null,
 *   maxLen?: number,
 * }} input
 */
export function titleWithLocalName(input) {
  const name = String(input?.name || "Recipe").trim();
  const local = String(input?.localName || "").trim();
  const country = String(input?.country || "").trim();
  const maxLen = input?.maxLen || 60;
  const countryBit = country ? ` — ${country}` : "";

  const localDiffers =
    local &&
    local.toLowerCase() !== name.toLowerCase() &&
    !name.toLowerCase().includes(local.toLowerCase());

  let title = localDiffers
    ? `${name} (${local}) Recipe${countryBit}`
    : `${name} Recipe${countryBit}`;
  if (title.length > maxLen && localDiffers) {
    title = `${name} (${local})${countryBit}`;
  }
  if (title.length > maxLen) {
    title = `${name} Recipe${countryBit}`;
  }
  if (title.length > maxLen) {
    title = `${name}${countryBit} | LadhaQuest`;
  }
  if (title.length > maxLen) {
    title = `${name.slice(0, 40).trim()} | LadhaQuest`;
  }
  if (!title.includes("LadhaQuest") && title.length <= maxLen - 14) {
    title = `${title} | LadhaQuest`;
  }
  return title.length > maxLen ? title.slice(0, maxLen - 1).trim() + "…" : title;
}
