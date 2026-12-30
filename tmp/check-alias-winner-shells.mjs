import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { RECIPE_ALIAS_PAIRS, canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const missingWinners = [];
const winnerRedirects = [];
for (const [loser, winner] of RECIPE_ALIAS_PAIRS) {
  const canon = canonicalRecipeSlug(winner);
  if (canon !== winner) winnerRedirects.push({ loser, winner, canon });
  if (!existsSync(join("public/recipe", winner, "index.html"))) {
    missingWinners.push({ loser, winner, canon, canonShell: existsSync(join("public/recipe", canon, "index.html")) });
  }
}

const publishedNoShell = [];
for (const name of readdirSync("public/recipe")) {
  // shells present
}
const sitemap = readdirSync("public").filter((n) => n.startsWith("sitemap") && n.endsWith(".xml"));
console.log("alias pairs", RECIPE_ALIAS_PAIRS.length);
console.log("winners missing shells", missingWinners.length);
console.log(missingWinners.slice(0, 30));
console.log("winners that themselves alias", winnerRedirects.length);
console.log(winnerRedirects.slice(0, 20));
