import {
  COMPARISON_GUIDES as COMPARISON_GUIDES_JS,
  getComparisonGuide as getComparisonGuideJs,
  listComparisonGuidePaths as listComparisonGuidePathsJs,
} from "./comparisonGuides.mjs";

export type ComparisonGuide = {
  path: string;
  title: string;
  description: string;
  h1: string;
  keywords: string;
  directAnswer: string;
  intro: string;
  sections: { heading: string; paragraphs: string[] }[];
  faqs: { q: string; a: string }[];
  recipeLinks: { href: string; label: string }[];
  related: { href: string; label: string }[];
  table?: { caption: string; columns: string[]; rows: string[][] };
};

export const COMPARISON_GUIDES = COMPARISON_GUIDES_JS as ComparisonGuide[];

export function getComparisonGuide(path: string): ComparisonGuide | null {
  return getComparisonGuideJs(path);
}

export function listComparisonGuidePaths(): string[] {
  return listComparisonGuidePathsJs();
}
