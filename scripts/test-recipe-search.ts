/**
 * Acceptance checks for synonym / typo-tolerant recipe search.
 * Run: node --experimental-strip-types scripts/test-recipe-search.ts
 */
import {
  explainRecipeMatch,
  expandSearchQuery,
  haystackContainsTerm,
  recipeHasIngredient,
  recipeMatchesQuery,
  searchRecipes,
} from "../src/lib/recipeSearch.ts";

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${msg}`);
  } else {
    failed++;
    console.error(`  ✗ ${msg}`);
  }
}

console.log("expandSearchQuery — jollof aliases");
{
  const e = expandSearchQuery("jolof");
  assert(e.terms.includes("jollof"), "jolof expands to jollof");
  assert(e.expanded, "jolof marked expanded");
  assert(!!e.suggestion, "jolof has suggestion");
}

console.log("expandSearchQuery — ugali family");
{
  const e = expandSearchQuery("nsima");
  assert(e.terms.includes("ugali") || e.terms.includes("sadza"), "nsima links to ugali/sadza");
}

console.log("expandSearchQuery — typo tolerance");
{
  const e = expandSearchQuery("jellof");
  assert(e.terms.includes("jollof"), "jellof → jollof");
  const e2 = expandSearchQuery("ugalii");
  assert(e2.terms.includes("ugali"), "ugalii → ugali");
  const e3 = expandSearchQuery("injra");
  assert(e3.terms.includes("injera"), "injra → injera");
}

console.log("haystackContainsTerm — no pap/paprika false positive");
{
  assert(haystackContainsTerm("south african pap with gravy", "pap"), "pap matches word pap");
  assert(!haystackContainsTerm("smoked paprika powder", "pap"), "pap does not match paprika");
  assert(!haystackContainsTerm("achara pickled vegetables", "acha"), "acha does not prefix-match achara");
}

console.log("recipeMatchesQuery — dish samples");
{
  const jollof = { name: "Nigerian Jollof Rice", country: "Nigeria", summary: "Party rice", tags: ["rice"] };
  const ugali = { name: "Ugali and Sukuma Wiki", country: "Kenya", summary: "Maize staple", tags: [] };
  const injera = { name: "Ethiopian Injera", country: "Ethiopia", summary: "Teff flatbread", tags: ["bread"] };
  const paprikaSoup = { name: "Paprika Chicken Soup", country: "Global", summary: "Smoked paprika", tags: [] };

  assert(recipeMatchesQuery(jollof, "jolof"), "jolof matches Jollof Rice");
  assert(recipeMatchesQuery(jollof, "djolof"), "djolof matches Jollof Rice");
  assert(recipeMatchesQuery(ugali, "nshima"), "nshima matches Ugali");
  assert(recipeMatchesQuery(ugali, "sadza"), "sadza matches Ugali dish");
  assert(recipeMatchesQuery(injera, "enjera"), "enjera matches Injera");
  const pondu = { name: "Pondu", country: "Democratic Republic of the Congo", summary: "Cassava leaves", tags: [] };
  assert(recipeMatchesQuery(pondu, "saka-saka"), "saka-saka matches Pondu");
  const bissap = { name: "Zobo Drink", country: "Nigeria", summary: "Hibiscus", tags: ["drink"] };
  assert(recipeMatchesQuery(bissap, "sobolo"), "sobolo matches Zobo");
  const to = { name: "Tô", country: "Burkina Faso", summary: "Millet swallow", tags: [] };
  assert(recipeMatchesQuery(to, "toh"), "toh matches Tô");
  assert(!recipeMatchesQuery(paprikaSoup, "pap"), "pap does not match paprika soup");
  const achara = { name: "Achara (Pickled Vegetables)", country: "Nigeria", summary: "Pickled vegetables", tags: [] };
  const injeraOnly = { name: "Ethiopian Injera", country: "Ethiopia", summary: "Teff flatbread", tags: ["bread"] };
  const genericRice = { name: "Coconut Rice", country: "Kenya", summary: "Rice cooked in coconut milk", tags: ["rice"] };
  const toDish = { name: "Tô", country: "Burkina Faso", summary: "Millet swallow served hot", tags: [] };
  const summaryTo = { name: "Chicken Stew", country: "Ghana", summary: "Simmer to thicken the sauce", tags: [] };
  assert(!recipeMatchesQuery(achara, "fonio"), "fonio/acha does not match Achara");
  assert(!recipeMatchesQuery(injeraOnly, "fonio"), "fonio does not match injera via flour");
  assert(!recipeMatchesQuery(genericRice, "jollof rice"), "jollof rice does not match generic rice");
  assert(!recipeMatchesQuery(genericRice, "thieboudienne"), "thieboudienne does not match generic rice");
  assert(recipeMatchesQuery(toDish, "tô"), "tô matches Tô by name");
  assert(!recipeMatchesQuery(summaryTo, "tô"), "tô does not match the word to in a summary");
}

console.log("searchRecipes — ranking");
{
  const recipes = [
    { name: "Tomato Stew", country: "Nigeria" },
    { name: "Party Jollof Rice", country: "Ghana" },
    { name: "Vegetable Soup", country: "Kenya" },
  ];
  const ranked = searchRecipes(recipes, "jolof");
  assert(ranked.length >= 1, "at least one jollof hit");
  assert(ranked[0].name.includes("Jollof"), "Jollof ranks first for jolof");
}

console.log("local names — haystack and explanation");
{
  const matoke = {
    name: "Steamed plantain",
    country: "Uganda",
    local_names: ["Matooke"],
  };
  assert(recipeMatchesQuery(matoke, "matooke"), "matooke matches local name");
  const expanded = expandSearchQuery("matooke");
  assert(explainRecipeMatch(matoke, expanded) === "Matched a local name", "explains local-name hit");
}

console.log("recipeHasIngredient — graph text preferred");
{
  const withGraph = {
    name: "Cassava Leaves Stew",
    ingredients: [{ name: "water" }],
    graph_ingredient_text: "cassava muhogo manihot esculenta",
  };
  assert(recipeHasIngredient(withGraph, "muhogo"), "muhogo hits graph alias");
  assert(recipeHasIngredient(withGraph, "cassava"), "cassava hits graph name");
  assert(!recipeHasIngredient(withGraph, "teff"), "teff does not false-match");
}

console.log("\n" + "=".repeat(40));
console.log(`Passed: ${passed}  Failed: ${failed}`);
if (failed > 0) process.exit(1);
