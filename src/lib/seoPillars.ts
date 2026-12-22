import {
  SEO_PILLARS as SEO_PILLARS_JS,
  getSeoPillar as getSeoPillarJs,
  listSeoPillarPaths as listSeoPillarPathsJs,
} from "./seoPillars.mjs";

export type SeoPillarFaq = { q: string; a: string };

export type SeoPillar = {
  path: string;
  title: string;
  description: string;
  h1: string;
  keywords: string;
  intro: string;
  directAnswer: string;
  sections: { heading: string; paragraphs: string[] }[];
  faqs: SeoPillarFaq[];
  featuredSlugs?: string[];
  countrySlug?: string;
  countrySlugs?: string[];
  categoryNeedles?: string[];
  continent?: string;
  dietTag?: string;
  relatedPillars?: { href: string; label: string }[];
  relatedCountries?: { href: string; label: string }[];
};

export const SEO_PILLARS = SEO_PILLARS_JS as SeoPillar[];

export function getSeoPillar(path: string): SeoPillar | null {
  return getSeoPillarJs(path);
}

export function listSeoPillarPaths(): string[] {
  return listSeoPillarPathsJs();
}
