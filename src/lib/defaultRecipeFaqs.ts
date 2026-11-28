/** Fallback FAQs so every African recipe page can emit FAQPage schema + visible Q&A. */

export type DefaultFaq = { q: string; a: string };

export function buildDefaultRecipeFaqs(input: {
  name: string;
  country?: string | null;
  prepTime?: number | null;
  cookTime?: number | null;
  servings?: number | null;
}): DefaultFaq[] {
  const { name, country, prepTime, cookTime, servings } = input;
  const place = country || "African";
  const total =
    typeof prepTime === "number" && typeof cookTime === "number"
      ? prepTime + cookTime
      : null;

  return [
    {
      q: `How do you make ${name}?`,
      a: `Follow the ingredient list and numbered method on this LadhaQuest page for an authentic ${place} ${name} recipe. Prep your ingredients first, then cook step by step, adjusting heat for your stove.`,
    },
    {
      q: `How long does ${name} take to cook?`,
      a:
        total != null
          ? `Plan about ${total} minutes total (${prepTime} minutes prep and ${cookTime} minutes cook), depending on your stove and batch size.`
          : `Check the prep and cook times on the recipe card above. Times vary by stove, pot size, and whether you are cooking for a crowd.`,
    },
    {
      q: `What can I serve with ${name}?`,
      a: `Pair ${name} with a matching African staple or side from the same cuisine — rice, swallow, flatbread, or greens — and browse more ${place} recipes on the country hub for a full meal.`,
    },
    {
      q: `Can I make ${name} without specialty ingredients?`,
      a: `Often yes. Use the ingredient substitutions on this page and the African ingredients guide for diaspora-friendly swaps while keeping the dish recognizable.`,
    },
    ...(servings
      ? [
          {
            q: `How many people does this ${name} recipe serve?`,
            a: `As written, this recipe serves about ${servings}. Use the servings control to scale ingredients up or down before you shop or cook.`,
          },
        ]
      : []),
  ];
}
