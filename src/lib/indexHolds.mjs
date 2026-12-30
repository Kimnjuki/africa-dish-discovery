/**
 * Single recipes kept out of search while their content rights are reviewed.
 * Remove a slug here once the owner has cleared it.
 * @type {Record<string, string>}
 */
export const INDEX_HOLDS = {
  taameya: "Matches the cookbook-rights filter and shares quantities with the quarantined taameya-egypt-mina import.",
};

/** @param {string|null|undefined} slug */
export function isIndexHeld(slug) {
  return Boolean(slug) && Object.prototype.hasOwnProperty.call(INDEX_HOLDS, slug);
}
