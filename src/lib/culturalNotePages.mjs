/**
 * Spirits described for cultural context only. These pages carry no ingredients or method,
 * stay out of search and recipe lists, and never load ads or Recipe markup.
 * The slug list backs up `recipes.item_type`, so the rule holds even before the row loads.
 */
import { seoTitle } from "./seoTitle.mjs";

export const CULTURAL_NOTE_ITEM_TYPE = "cultural_note";
export const CULTURAL_NOTE_SLUGS = new Set(["waragi-uganda", "lotoko-drc"]);

/** Value for `.not("slug", "in", …)` on recipe lists that do not filter on noindex. */
export const CULTURAL_NOTE_SLUG_FILTER = `(${[...CULTURAL_NOTE_SLUGS].join(",")})`;

export const CULTURAL_NOTE_SAFETY =
  "This page describes the drink for cultural context only and gives no recipe. Home-made and unregulated spirits can contain methanol, which can cause blindness or death. For adults of legal drinking age, a sealed product from a licensed commercial producer is the safe option.";

/** @param {{ slug?: string | null, item_type?: string | null } | null | undefined} recipe */
export function isCulturalNote(recipe) {
  return Boolean(recipe) && (recipe.item_type === CULTURAL_NOTE_ITEM_TYPE || CULTURAL_NOTE_SLUGS.has(recipe.slug || ""));
}

/** @param {string} pathname */
export function isCulturalNotePath(pathname) {
  const match = String(pathname || "").match(/^\/recipe\/([^/]+)\/?$/);
  return Boolean(match) && CULTURAL_NOTE_SLUGS.has(match[1]);
}

/** @param {{ name?: string | null, country?: string | null, summary?: string | null }} recipe */
export function culturalNoteMeta(recipe) {
  const name = recipe.name || "";
  return {
    title: seoTitle(recipe.country ? `${name} (${recipe.country}): Cultural Note` : `${name}: Cultural Note`),
    description: recipe.summary || `${name}: a cultural note.`,
  };
}
