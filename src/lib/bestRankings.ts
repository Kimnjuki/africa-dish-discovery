import {
  BEST_LISTS as BEST_LISTS_JS,
  BEST_METHODOLOGY as BEST_METHODOLOGY_JS,
  BEST_SEO as BEST_SEO_JS,
  getBestList as getBestListJs,
  listBestPaths as listBestPathsJs,
} from "./bestRankings.mjs";

export type RankedDish = {
  slug: string;
  name: string;
  country: string;
  note: string;
};

export type BestList = {
  id: string;
  path: string;
  title: string;
  description: string;
  h1: string;
  keywords: string;
  blurb: string;
  kind: "dishes" | "cuisines";
  dishes?: RankedDish[];
};

export const BEST_LISTS = BEST_LISTS_JS as BestList[];
export const BEST_SEO = BEST_SEO_JS;
export const BEST_METHODOLOGY = BEST_METHODOLOGY_JS as string;

export function getBestList(path: string): BestList | null {
  return getBestListJs(path) as BestList | null;
}

export function listBestPaths(): string[] {
  return listBestPathsJs();
}
