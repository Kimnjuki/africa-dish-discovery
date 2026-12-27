/** Maps canonical country slugs to keyword recipe-pillar URLs. */
import { SEO_PILLARS } from "./seoPillars.mjs";

export const COUNTRY_RECIPE_PILLARS = {
  kenya: { path: "/kenyan-recipes", label: "Kenyan recipes hub" },
  nigeria: { path: "/nigerian-recipes", label: "Nigerian recipes hub" },
  ghana: { path: "/ghanaian-recipes", label: "Ghanaian recipes hub" },
  ethiopia: { path: "/ethiopian-recipes", label: "Ethiopian recipes hub" },
  "south-africa": { path: "/south-african-recipes", label: "South African recipes hub" },
  egypt: { path: "/egyptian-recipes", label: "Egyptian recipes hub" },
  senegal: { path: "/senegalese-recipes", label: "Senegalese recipes hub" },
  tanzania: { path: "/tanzanian-recipes", label: "Tanzanian recipes hub" },
  morocco: { path: "/moroccan-recipes", label: "Moroccan recipes hub" },
  zambia: { path: "/zambian-recipes", label: "Zambian recipes hub" },
  cameroon: { path: "/cameroonian-recipes", label: "Cameroonian recipes hub" },
  "democratic-republic-of-the-congo": { path: "/congolese-recipes", label: "Congolese recipes hub" },
  "republic-of-the-congo": { path: "/congolese-recipes", label: "Congolese recipes hub" },
  mali: { path: "/malian-recipes", label: "Malian recipes hub" },
  chad: { path: "/chadian-recipes", label: "Chadian recipes hub" },
  "burkina-faso": { path: "/burkinabe-recipes", label: "Burkinabè recipes hub" },
};

const WEST_AFRICAN_COUNTRY_SLUGS = new Set([
  "benin",
  "burkina-faso",
  "cape-verde",
  "cote-divoire",
  "gambia",
  "ghana",
  "guinea",
  "guinea-bissau",
  "liberia",
  "mali",
  "mauritania",
  "niger",
  "nigeria",
  "senegal",
  "sierra-leone",
  "togo",
]);

const REGION_HUB_LABELS = {
  "/east-african-recipes": "East African recipes",
  "/central-african-recipes": "Central African recipes",
  "/sahel-recipes": "Sahel recipes",
  "/north-african-recipes": "North African recipes",
  "/west-african-recipes": "West African recipes",
};

/** @param {string | null | undefined} slug */
export function countryRecipePillar(slug) {
  if (!slug) return null;
  return COUNTRY_RECIPE_PILLARS[slug] || null;
}

/** Regional hubs that should receive crawl links from a country page. */
export function countryRegionHubs(slug) {
  if (!slug) return [];
  /** @type {{ path: string, label: string }[]} */
  const links = [];
  const seen = new Set();
  const add = (path, label) => {
    if (!path || seen.has(path)) return;
    seen.add(path);
    links.push({ path, label });
  };
  for (const pillar of SEO_PILLARS) {
    if ((pillar.countrySlugs || []).includes(slug)) {
      add(pillar.path, REGION_HUB_LABELS[pillar.path] || pillar.title.split(":")[0].trim());
    }
  }
  if (WEST_AFRICAN_COUNTRY_SLUGS.has(slug)) {
    add("/west-african-recipes", REGION_HUB_LABELS["/west-african-recipes"]);
  }
  return links;
}
