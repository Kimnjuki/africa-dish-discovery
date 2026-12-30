import { existsSync, readFileSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { listRecipeAliasRedirectPaths } from "../src/lib/recipeSlugAliases.mjs";

const nginx = readFileSync("nginx.conf", "utf8");
const map = new Map(SOFT404_PATH_REDIRECTS);
for (const [from, to] of listRecipeAliasRedirectPaths()) {
  if (!map.has(from)) map.set(from, to);
}

function dest(path) {
  return map.get(path) || map.get(path.replace(/\/$/, "")) || null;
}

const chains = [];
const missing = [];
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  const next = dest(to);
  if (next && next !== to) chains.push({ from, to, next });
  if (to.startsWith("/recipe/")) {
    const slug = to.slice("/recipe/".length).replace(/\/$/, "");
    if (!existsSync(`public/recipe/${slug}/index.html`) && !dest(to)) {
      missing.push({ from, to });
    }
  }
}

console.log("soft404 entries", SOFT404_PATH_REDIRECTS.length);
console.log("two-hop chains", chains.length);
console.log(chains.slice(0, 40));
console.log("redirects to missing recipe shells", missing.length);
console.log(missing.slice(0, 40));

const aliasMissing = [];
for (const [from, to] of listRecipeAliasRedirectPaths()) {
  if (dest(from) && dest(from) !== to) continue; // soft404 wins
  const slug = to.slice("/recipe/".length);
  if (!existsSync(`public/recipe/${slug}/index.html`) && !dest(to)) aliasMissing.push({ from, to });
}
console.log("alias 301 to missing winner without later redirect", aliasMissing.length);
console.log(aliasMissing);
