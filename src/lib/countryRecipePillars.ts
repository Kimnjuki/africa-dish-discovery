/** Maps canonical country slugs to keyword recipe-pillar URLs. */
export const COUNTRY_RECIPE_PILLARS: Record<string, { path: string; label: string }> = {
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

export function countryRecipePillar(slug: string | null | undefined) {
  if (!slug) return null;
  return COUNTRY_RECIPE_PILLARS[slug] || null;
}
