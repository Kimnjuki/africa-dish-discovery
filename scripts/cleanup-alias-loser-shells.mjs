/**
 * Remove public/recipe shells for alias losers and orphan *-egypt-mina slugs.
 * nginx already 301s these; keeping self-canonical 200 HTML feeds GSC
 * "Duplicate, Google chose different canonical" + Soft 404.
 *
 *   node scripts/cleanup-alias-loser-shells.mjs
 *   node scripts/cleanup-alias-loser-shells.mjs --dry
 */
import { existsSync, rmSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RECIPE_SITEMAP_EXCLUDES,
  recipeAliasRedirectTarget,
  canonicalRecipeSlug,
} from "../src/lib/recipeSlugAliases.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dry = process.argv.includes("--dry");
const recipeRoot = resolve(root, "public/recipe");

const soft404RecipeLosers = new Set(
  SOFT404_PATH_REDIRECTS.filter(([from, to]) => {
    if (!from.startsWith("/recipe/")) return false;
    // Trailing-slash canonicalization is not a loser URL.
    const bare = from.replace(/\/$/, "");
    return to !== bare;
  }).map(([from]) => from.replace(/^\/recipe\//, "").replace(/\/$/, ""))
);

let removed = 0;
let kept = 0;
for (const name of readdirSync(recipeRoot, { withFileTypes: true })) {
  if (!name.isDirectory()) continue;
  const slug = name.name;
  const winner = canonicalRecipeSlug(slug);
  const drop =
    RECIPE_SITEMAP_EXCLUDES.has(slug) ||
    Boolean(recipeAliasRedirectTarget(slug)) ||
    soft404RecipeLosers.has(slug) ||
    (slug.endsWith("-egypt-mina") && winner === slug);
  if (!drop) {
    kept += 1;
    continue;
  }
  const dir = resolve(recipeRoot, slug);
  if (!existsSync(dir)) continue;
  console.log(`${dry ? "DRY " : "RM  "} /recipe/${slug}${winner !== slug ? ` → ${winner}` : ""}`);
  if (!dry) rmSync(dir, { recursive: true, force: true });
  removed += 1;
}
console.log(`Done. removed=${removed} kept=${kept}${dry ? " (dry)" : ""}`);
