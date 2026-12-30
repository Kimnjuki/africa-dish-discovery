import { existsSync } from "node:fs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const missing = [
  "pilau-tanzania",
  "fruta-pão-assada-sao-tome-and-principe",
  "fruta-pao-assada-sao-tome-and-principe",
  "frango-à-cabidela-santomense-sao-tome-and-principe",
  "bourgeois-grillé-seychelles",
  "banku-okro-stew-ghana",
  "prego-no-pão-mozambique",
  "bobotie-south-africa",
  "eba-nigeria",
  "sukuma-wiki-kenyan-collards",
  "ad-m-soup-togo",
  "pepesup-equatorial-guinea",
  "moul-south-sudan",
  "pepesup-gabon",
  "ifisashi-peanut-greens-zambia",
  "cachupa-rica-cape-verde",
  "chambo-ya-kuuka-malawi",
  "firfir-chechebsa-ethiopia-eritrea",
  "akara-beans-fritters-west-africa",
  "kaimati-mahamri-breakfast-kenya-tanzania",
  "sambos",
];
for (const slug of missing) {
  const canon = canonicalRecipeSlug(slug);
  console.log(
    slug,
    "->",
    canon,
    "canonShell",
    existsSync(`public/recipe/${canon}/index.html`)
  );
}
