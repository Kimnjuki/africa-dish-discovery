/** Home > Country > Dish, shared by the prerendered shell and the app. */
import { INDEXABLE_AFRICAN_COUNTRY_SLUGS, canonicalCountrySlug, countryDisplayName } from "./countryCanonical.mjs";

const SITE = "https://www.ladhaquest.com";
export const BREADCRUMB_SCHEMA_ID = "breadcrumb-schema";

/** @returns {{ label: string, href?: string }[]} */
export function recipeBreadcrumbs(country, dish) {
  const slug = country ? canonicalCountrySlug(country) : null;
  const parent = slug && INDEXABLE_AFRICAN_COUNTRY_SLUGS.has(slug)
    ? { label: countryDisplayName(slug) || country, href: `/country/${slug}` }
    : { label: "Recipes", href: "/recipe-index" };
  return [{ label: "Home", href: "/" }, parent, { label: dish }];
}

/**
 * @param {{ label: string, href?: string }[]} items
 * @param {string} [path] Page the trail belongs to; gives the list a stable @id.
 */
export function breadcrumbSchema(items, path) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    ...(path ? { "@id": `${SITE}${path}#breadcrumb` } : {}),
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: `${SITE}${c.href}` } : path && i === items.length - 1 ? { item: `${SITE}${path}` } : {}),
    })),
  };
}
