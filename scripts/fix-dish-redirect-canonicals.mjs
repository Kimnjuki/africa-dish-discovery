/**
 * Rewrite public/dish meta-refresh shells so canonical/refresh targets use
 * canonicalRecipeSlug (never *-egypt-mina / accented losers).
 * Skips shells that already point at /country/* or other non-recipe hubs.
 *
 *   node scripts/fix-dish-redirect-canonicals.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dishRoot = resolve(root, "public/dish");

const soft404 = new Map(
  SOFT404_PATH_REDIRECTS.filter(([from]) => from.startsWith("/dish/")).map(([from, to]) => [
    from.slice("/dish/".length),
    to,
  ])
);

function dishRedirectHtml(recipeSlug) {
  const target = `https://www.ladhaquest.com/recipe/${recipeSlug}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${target}" />
  <meta http-equiv="refresh" content="0;url=/recipe/${recipeSlug}" />
  <title>Redirecting to recipe…</title>
  <script>location.replace("/recipe/${recipeSlug}");</script>
</head>
<body>
  <p>This dish is published as a recipe. <a href="/recipe/${recipeSlug}">Continue to the recipe</a>.</p>
</body>
</html>
`;
}

function hubRedirectHtml(path) {
  const target = `https://www.ladhaquest.com${path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${target}" />
  <meta http-equiv="refresh" content="0;url=${path}" />
  <title>Redirecting…</title>
  <script>location.replace("${path}");</script>
</head>
<body>
  <p>This page has moved. <a href="${path}">Continue</a>.</p>
</body>
</html>
`;
}

let fixed = 0;
let skipped = 0;
for (const d of readdirSync(dishRoot, { withFileTypes: true }).filter((x) => x.isDirectory())) {
  const path = resolve(dishRoot, d.name, "index.html");
  const html = readFileSync(path, "utf8");
  if (!html.includes('http-equiv="refresh"') && !html.includes("noindex")) {
    skipped += 1;
    continue;
  }

  const softTo = soft404.get(d.name);
  if (softTo && !softTo.startsWith("/recipe/")) {
    const next = hubRedirectHtml(softTo);
    if (next !== html) {
      writeFileSync(path, next);
      fixed += 1;
    } else skipped += 1;
    continue;
  }

  const m =
    html.match(/url=\/recipe\/([^"'>\s]+)/) ||
    html.match(/href="https:\/\/www\.ladhaquest\.com\/recipe\/([^"]+)"/) ||
    html.match(/\/recipe\/([^"'>\s]+)/);
  let targetSlug = softTo
    ? softTo.replace(/^\/recipe\//, "")
    : m
      ? decodeURIComponent(m[1])
      : null;
  if (!targetSlug) {
    targetSlug = canonicalRecipeSlug(d.name);
  } else {
    targetSlug = canonicalRecipeSlug(targetSlug);
  }
  if (!targetSlug || targetSlug.includes("/")) {
    skipped += 1;
    continue;
  }
  const next = dishRedirectHtml(targetSlug);
  if (next !== html) {
    writeFileSync(path, next);
    fixed += 1;
  } else {
    skipped += 1;
  }
}
console.log(`Fixed ${fixed} dish redirect shells (${skipped} unchanged/skipped)`);
