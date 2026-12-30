import { existsSync, readFileSync } from "node:fs";
import { RECIPE_SEO_OVERRIDES as O } from "../src/lib/recipeSeoOverrides.mjs";
import { RECIPE_SEO_ENRICHMENT as E } from "../src/lib/recipeSeoEnrichment.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

for (const [file, marker, end] of [
  ["src/lib/recipeSeoOverrides.mjs", "RECIPE_SEO_OVERRIDES = {", "DISH_SEO_OVERRIDES"],
  ["src/lib/recipeSeoEnrichment.mjs", "RECIPE_SEO_ENRICHMENT = {", "function canonicalizeInternalLinks"],
]) {
  const src = readFileSync(file, "utf8");
  const body = src.slice(src.indexOf(marker), src.indexOf(end));
  const keys = [...body.matchAll(/^  (?:"([^"]+)"|([a-z0-9-]+)): \{/gm)].map((m) => m[1] || m[2]);
  const seen = {};
  for (const k of keys) seen[k] = (seen[k] || 0) + 1;
  console.log(file, "keys", keys.length, "dupes", Object.entries(seen).filter(([, v]) => v > 1));
}

for (const [k, v] of Object.entries(O)) {
  const issues = [];
  if (v.title.length > 60) issues.push(`T${v.title.length}`);
  if (v.description.length > 155) issues.push(`D${v.description.length}`);
  if (!existsSync(`public/recipe/${canonicalRecipeSlug(k)}/index.html`)) issues.push("NO-SHELL");
  if (issues.length) console.log("override", k, issues.join(","));
}
for (const [k, v] of Object.entries(E)) {
  if (!existsSync(`public/recipe/${canonicalRecipeSlug(k)}/index.html`)) console.log("enrichment NO-SHELL", k);
  for (const link of v.internalLinks || []) {
    const m = link.href.match(/^\/recipe\/(.+)$/);
    if (m && !existsSync(`public/recipe/${canonicalRecipeSlug(m[1])}/index.html`)) console.log("enrichment dead link", k, link.href);
  }
}
console.log("overrides", Object.keys(O).length, "enrichment", Object.keys(E).length);
