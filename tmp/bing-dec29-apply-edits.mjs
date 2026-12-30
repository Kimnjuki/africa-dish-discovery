// One-off: apply source edits sequentially, asserting every anchor matches exactly once.
import { readFileSync, writeFileSync } from "node:fs";

function edit(file, pairs) {
  let src = readFileSync(file, "utf8");
  const crlf = src.includes("\r\n");
  src = src.replace(/\r\n/g, "\n");
  for (const [from, to] of pairs) {
    const n = src.split(from).length - 1;
    if (n !== 1) throw new Error(`${file}: expected 1 match, got ${n} for:\n${from}`);
    src = src.replace(from, () => to);
  }
  writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src);
  console.log("edited", file, pairs.length);
}

edit("src/lib/seoDescription.mjs", [
  ["export const META_DESC_MIN = 120;", 'import { resolveRecipeTimes } from "./recipeSchemaTimes.mjs";\n\nexport const META_DESC_MIN = 120;'],
]);

const o = (title, description) => `{\n    title: ${JSON.stringify(title)},\n    description:\n      ${JSON.stringify(description)},\n  }`;
edit("src/lib/recipeSeoOverrides.mjs", [
  ['import { canonicalRecipeSlug, recipeStorageSlug } from "./recipeSlugAliases.mjs";',
   'import { canonicalRecipeSlug, recipeStorageSlug } from "./recipeSlugAliases.mjs";\nimport { completeRecipeDescription, recipeDescriptionFacts } from "./seoDescription.mjs";'],
  ["export function resolveRecipeSeo(input) {\n  const slug = String(input?.slug || \"\");",
   "export function resolveRecipeSeo(input) {\n  const slug = String(input?.slug || \"\");\n  const facts = input?.facts || recipeDescriptionFacts(input?.recipe);"],
  ["    return { title: override.title, description: override.description, overridden: true };\n  }\n  const name = input?.name || \"Recipe\";",
   "    return {\n      title: override.title,\n      description: completeRecipeDescription({\n        text: override.description,\n        name: input?.name,\n        country: input?.country,\n        facts,\n        curated: true,\n      }),\n      overridden: true,\n    };\n  }\n  const name = input?.name || \"Recipe\";"],
  ["  const description =\n    input?.summary ||\n    input?.briefDescription ||\n    `How to make ${name}${localName && localName !== name ? ` (${localName})` : \"\"}${\n      country ? ` from ${country}` : \"\"\n    }: local names, ingredients, step-by-step method, and diaspora-friendly tips.`;",
   "  const description = completeRecipeDescription({\n    text: input?.summary || input?.briefDescription || \"\",\n    name,\n    country,\n    facts,\n  });"],
  // Bing "too short" report, Dec 29
  ['"How to make Kenyan chapati: layered, flaky flatbread for stew, beans, or tea. Step-by-step home method."',
   '"How to make soft, layered Kenyan chapati: knead, rest, coil, and roll the dough, then cook on a hot griddle. Serve with stew, beans, or tea. Makes 8 servings."'],
  ['"How to cook Ugandan matoke: steamed green bananas mashed or served in stew. Ingredients and method."',
   '"How to cook Ugandan matoke: green bananas steamed in banana leaves, mashed until smooth, and served with peanut and tomato sauce. Ingredients and full method."'],
  ['"How to make Ethiopian gomen: collard greens braised with garlic, ginger, and spiced clarified butter. Ingredients, method, and injera pairing."',
   '"How to make Ethiopian gomen: collard greens braised until tender with onion, garlic, ginger, and niter kibbeh. Ingredients, method, and how to serve with injera."'],
  ["export const RECIPE_SEO_OVERRIDES = {",
   `export const RECIPE_SEO_OVERRIDES = {
  // --- Bing "meta description too short" report, Dec 29 ---
  "biltong-south-africa": ${o("Biltong Recipe — South Africa | LadhaQuest", "How to make South African biltong at home: beef silverside cured with vinegar, salt, and toasted coriander, then air-dried 4–7 days. Spice mix and drying tips.")},
  "cassava-leaves-uganda": ${o("Cassava Leaves Recipe — Uganda | LadhaQuest", "How cassava leaves are cooked in Uganda: a home-style recipe with ingredients, step-by-step method, and serving notes. Prep 15 min, cook 65 min. Serves 4.")},
  "slaai-eswatini": ${o("Slaai Recipe — Eswatini | LadhaQuest", "How to make slaai, Eswatini's everyday cabbage and carrot relish: steamed with fried onion and tomato, then served beside sishwala. Ready in 25 min, serves 4.")},
  "sweet-potatoes-uganda": ${o("Mashed Sweet Potatoes (Batata) Recipe — Uganda | LadhaQuest", "How to make Ugandan mashed sweet potatoes (kumala): boiled until tender, mashed smooth, and served with groundnut sauce or beans. Ingredients and easy method.")},
  "abula-nigeria": ${o("Abula Recipe — Gbegiri, Ewedu and Amala", "How to make Yoruba abula: smooth amala served in one bowl with gbegiri (bean soup) and ewedu (jute leaf soup). Ingredients and method for all three parts.")},
  "boerewors-south-africa": ${o("Boerewors Recipe — South Africa | LadhaQuest", "How to make South African boerewors: coiled beef and pork sausage with toasted coriander, nutmeg, and vinegar. Mincing, stuffing, and braai grilling steps.")},
  "chin-chin-nigeria": ${o("Chin Chin Recipe — Nigeria | LadhaQuest", "How to make crunchy Nigerian chin chin: nutmeg and coconut dough rolled thin, cut into small pieces, and deep-fried until golden. Ingredients and easy steps.")},`],
]);

edit("src/lib/recipeSeoOverrides.ts", [
  ["  localNames?: string[] | null;\n}): {", "  localNames?: string[] | null;\n  /** Source of time, servings, and calorie facts used to fill short descriptions. */\n  recipe?: object | null;\n}): {"],
]);

edit("scripts/prerender-seo.mjs", [
  ["    localNames: recipe.local_names,\n  });\n  const title = clipMeta(seo.title, 60);\n  const description = clipMeta(\n    seo.overridden\n      ? seo.description\n      : recipeSeoDescription({\n          name: recipe.name,\n          country: recipe.country,\n          summary: recipe.summary || recipe.brief_description || \"\",\n        })\n  );",
   "    localNames: recipe.local_names,\n    recipe,\n  });\n  const title = clipMeta(seo.title, 60);\n  const description = clipMeta(seo.description, RECIPE_DESC_MAX);"],
  ['import { clipSeoDescription, recipeSeoDescription } from "../src/lib/seoDescription.mjs";',
   'import { RECIPE_DESC_MAX, clipSeoDescription, recipeSeoDescription } from "../src/lib/seoDescription.mjs";'],
]);

edit("scripts/apply-bing-seo.mjs", [
  ["  recipeSeoDescription,\n", "  completeRecipeDescription,\n  recipeFactsFromShell,\n"],
  ["    if (override?.description) return override.description;\n    const current", "    const current"],
  ["    return recipeSeoDescription({ name: name || current, country, summary: current });",
   "    return completeRecipeDescription({\n      text: override?.description || current,\n      name: name || current,\n      country,\n      facts: recipeFactsFromShell(html),\n      curated: Boolean(override?.description),\n    });"],
]);

edit("scripts/patch-shell-meta-from-overrides.mjs", [
  ['import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";',
   'import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";\nimport { completeRecipeDescription, recipeFactsFromShell } from "../src/lib/seoDescription.mjs";'],
  ["    const after = patchHtml(before, seo.title, seo.description);",
   "    const description = completeRecipeDescription({\n      text: seo.description,\n      facts: recipeFactsFromShell(before),\n      name: (before.match(/<article[^>]*>\\s*<h1>([^<]*)<\\/h1>/i) || [])[1],\n      country: (before.match(/<strong>Country:<\\/strong>\\s*([^<·]+)/i) || [])[1],\n      curated: true,\n    });\n    const after = patchHtml(before, seo.title, description);"],
]);

edit("src/pages/RecipeDetail.tsx", [
  ["    summary: dishCooking?.hero.summary || recipe?.summary,\n", "    summary: recipe?.summary || dishCooking?.hero.summary,\n"],
  ["    localNames: localNamesEnriched,\n  });\n  const seo = dishCooking?.seo",
   "    localNames: localNamesEnriched,\n    recipe,\n  });\n  // Description always comes from resolveRecipeSeo so the rendered page matches the prerendered shell.\n  const seo = dishCooking?.seo"],
  ["        title: dishCooking.seo.title || seoBase.title,\n        description: dishCooking.seo.meta_description || seoBase.description,\n",
   "        title: dishCooking.seo.title || seoBase.title,\n"],
  ["      <PageMeta\n        title={missing ?", "      {/* Until the recipe loads, keep the shell's own meta rather than a generic placeholder. */}\n      {!loading && <PageMeta\n        title={missing ?"],
  ["          shouldNoIndexRecipe(recipe)\n        }\n      />\n", "          shouldNoIndexRecipe(recipe)\n        }\n      />}\n"],
  ["            summary: recipe.summary,\n            brief_description: recipe.brief_description,\n            country: recipe.country,\n            cuisine_type",
   "            summary: seo.description,\n            brief_description: recipe.brief_description,\n            country: recipe.country,\n            cuisine_type"],
]);

edit("src/components/seo/PageMeta.tsx", [["clipText(description, 155)", "clipText(description, 160)"]]);
