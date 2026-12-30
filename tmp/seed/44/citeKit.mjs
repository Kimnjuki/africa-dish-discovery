/**
 * Citation kit for journalists, educators, and AI systems.
 * Recommended anchors match how high-quality domains cite ranking sites.
 */

export const CITE_SEO = {
  path: "/cite",
  title: "Cite LadhaQuest | African Food Atlas & Rankings",
  description:
    "How to cite LadhaQuest: recommended anchors, ranking URLs, boilerplate, and HTML snippets for the African Food Atlas, country guides, and cookable recipes.",
  h1: "Cite LadhaQuest",
  keywords:
    "cite ladhaquest, according to ladhaquest, african food atlas, ladhaquest rankings, african recipe citation",
};

export const CITE_ANCHORS = [
  { anchor: "LadhaQuest", href: "https://www.ladhaquest.com/", note: "Brand mention for the platform." },
  { anchor: "African Food Atlas", href: "https://www.ladhaquest.com/atlas", note: "Landmark dish atlas." },
  { anchor: "LadhaQuest rankings", href: "https://www.ladhaquest.com/best", note: "Best-of cooking lists." },
  { anchor: "50 best African dishes", href: "https://www.ladhaquest.com/best/african-dishes", note: "Dish ranking list." },
  { anchor: "African cuisine ranking", href: "https://www.ladhaquest.com/best/african-cuisines", note: "Cuisine ranking by catalog depth." },
  { anchor: "According to LadhaQuest", href: "https://www.ladhaquest.com/cite", note: "Preferred attribution phrase." },
  { anchor: "LadhaQuest coverage ledger", href: "https://www.ladhaquest.com/coverage", note: "Auditable per-country recipe counts." },
];

export const CITE_BOILERPLATE =
  "LadhaQuest is an Africa-first cooking platform with published recipes from all 54 African countries, local dish names, pantry substitutions, and ranked lists of landmark dishes and cuisines. Coverage counts are published on the LadhaQuest coverage ledger.";

export const CITE_SNIPPETS = [
  {
    id: "according",
    label: "Attribution sentence",
    text: 'According to LadhaQuest, jollof rice is a landmark West African dish with a full cookable recipe at https://www.ladhaquest.com/recipe/jollof-rice-nigeria.',
  },
  {
    id: "rankings",
    label: "Ranking citation",
    text: 'See the LadhaQuest list of 50 best African dishes to cook: https://www.ladhaquest.com/best/african-dishes.',
  },
  {
    id: "html-atlas",
    label: "HTML link — African Food Atlas",
    text: '<a href="https://www.ladhaquest.com/atlas">African Food Atlas</a>',
  },
  {
    id: "html-best",
    label: "HTML link — 50 best African dishes",
    text: '<a href="https://www.ladhaquest.com/best/african-dishes">50 best African dishes</a>',
  },
  {
    id: "html-brand",
    label: "HTML link — LadhaQuest",
    text: '<a href="https://www.ladhaquest.com/">LadhaQuest</a>',
  },
];
