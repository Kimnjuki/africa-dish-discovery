/** Maps canonical country slugs to keyword recipe-pillar URLs. */
export const COUNTRY_RECIPE_PILLARS: Record<string, { path: string; label: string }> = {
  kenya: { path: "/kenyan-recipes", label: "Kenyan recipes hub" },
  nigeria: { path: "/nigerian-recipes", label: "Nigerian recipes hub" },
  ghana: { path: "/ghanaian-recipes", label: "Ghanaian recipes hub" },
  ethiopia: { path: "/ethiopian-recipes", label: "Ethiopian recipes hub" },
  "south-africa": { path: "/south-african-recipes", label: "South African recipes hub" },
};

export function countryRecipePillar(slug: string | null | undefined) {
  if (!slug) return null;
  return COUNTRY_RECIPE_PILLARS[slug] || null;
}
