import { existsSync, readdirSync, readFileSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const dests = new Map();
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (!to.startsWith("/recipe/")) continue;
  const slug = to.slice("/recipe/".length).replace(/\/$/, "");
  if (existsSync(`public/recipe/${slug}/index.html`)) continue;
  if (!dests.has(to)) dests.set(to, []);
  dests.get(to).push(from);
}

const recipes = readdirSync("public/recipe");
function candidates(slug) {
  const parts = slug.split("-");
  const hits = recipes.filter((r) => r === slug || r.includes(parts[0]) || slug.includes(r.split("-")[0]));
  return hits.filter((r) => existsSync(`public/recipe/${r}/index.html`)).slice(0, 8);
}

const sitemap = readFileSync("public/sitemap-recipes.xml", "utf8");
for (const [to, froms] of dests) {
  const slug = to.slice(8);
  const canon = canonicalRecipeSlug(slug);
  console.log(JSON.stringify({
    to,
    inSitemap: sitemap.includes(`https://www.ladhaquest.com${to}<`),
    canon,
    canonShell: existsSync(`public/recipe/${canon}/index.html`),
    fromCount: froms.length,
    froms,
    candidates: candidates(slug),
  }));
}
console.log("unique missing dests", dests.size);
