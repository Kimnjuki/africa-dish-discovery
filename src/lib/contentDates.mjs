/**
 * Publication and modification dates from the content ledger (data/content-dates.json),
 * shared by the build and the app. scripts/apply-content-dates.mjs writes them into each
 * shell and into /data/content-dates.json for pages reached by in-app navigation.
 */

export const CONTENT_DATES_ID = "lq-content-dates";
export const CONTENT_DATES_URL = "/data/content-dates.json";

/** Topic hubs written as articles, not recipe listings. */
export const ARTICLE_PILLARS = new Set(["/african-breakfast-recipes", "/african-staple-foods"]);

/** Pages that carry article dates in meta tags and a visible "Updated" line. */
export function isDatedArticle(path) {
  return /^\/(recipe|blog|academy|guides)\/[^/]+$/.test(path) || ARTICLE_PILLARS.has(path);
}

/** JSON-LD date fields, leaving out any date that is not known. */
export function schemaDates(dates) {
  return {
    ...(dates?.datePublished ? { datePublished: dates.datePublished } : {}),
    ...(dates?.dateModified ? { dateModified: dates.dateModified } : {}),
  };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** UTC calendar day, the same in the build and in every visitor's time zone. */
export function isoDay(value) {
  const d = new Date(value || "");
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

/** "30 December 2026". */
export function formatContentDate(value) {
  const day = isoDay(value);
  if (!day) return "";
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
