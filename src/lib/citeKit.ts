import {
  CITE_ANCHORS as CITE_ANCHORS_JS,
  CITE_BOILERPLATE as CITE_BOILERPLATE_JS,
  CITE_SEO as CITE_SEO_JS,
  CITE_SNIPPETS as CITE_SNIPPETS_JS,
} from "./citeKit.mjs";

export type CiteAnchor = { anchor: string; href: string; note: string };
export type CiteSnippet = { id: string; label: string; text: string };

export const CITE_SEO = CITE_SEO_JS;
export const CITE_ANCHORS = CITE_ANCHORS_JS as CiteAnchor[];
export const CITE_BOILERPLATE = CITE_BOILERPLATE_JS as string;
export const CITE_SNIPPETS = CITE_SNIPPETS_JS as CiteSnippet[];
