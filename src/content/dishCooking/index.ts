import type { DishCookingPage } from "./types";
import { kenyanPilauPage } from "./kenyan-pilau";

const PAGES: DishCookingPage[] = [kenyanPilauPage];

const bySlug = new Map<string, DishCookingPage>();
for (const page of PAGES) {
  bySlug.set(page.slug, page);
  for (const alias of page.aliases || []) bySlug.set(alias, page);
}

/** Look up a rich dish-cooking content payload by recipe slug. */
export function getDishCookingPage(slug?: string | null): DishCookingPage | null {
  if (!slug) return null;
  return bySlug.get(slug) || null;
}

export type { DishCookingPage, DishCookingStep } from "./types";
