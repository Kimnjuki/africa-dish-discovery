import { readFileSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const sitemap = readFileSync("public/sitemap-recipes.xml", "utf8");
const slugs = [...sitemap.matchAll(/\/recipe\/([^<]+)<\/loc>/g)].map((m) => m[1]);
const slugSet = new Set(slugs);

function tokens(slug) {
  return slug
    .toLowerCase()
    .replace(/-mina$/, "")
    .split("-")
    .filter((t) => t && !["recipe", "with", "and", "the", "of"].includes(t));
}

const redirects = SOFT404_PATH_REDIRECTS.filter(
  ([from, to]) => from.startsWith("/recipe/") && String(to).startsWith("/country/")
);

const suspects = [];
for (const [from, to] of redirects) {
  const src = from.slice("/recipe/".length);
  const srcTokens = tokens(src);
  const hits = slugs.filter((slug) => {
    if (slug === src) return false;
    const t = tokens(slug);
    const overlap = srcTokens.filter((x) => t.includes(x));
    return overlap.length >= Math.min(2, srcTokens.length) && overlap.length / srcTokens.length >= 0.5;
  });
  if (slugSet.has(src)) {
    suspects.push({ from, to, reason: "source slug is published in sitemap", hits: [src] });
    continue;
  }
  if (hits.length) {
    suspects.push({ from, to, reason: "possible published sibling", hits: hits.slice(0, 8) });
  }
}

console.log(JSON.stringify({ countryRedirects: redirects.length, suspects: suspects.length }, null, 2));
for (const row of suspects.slice(0, 40)) {
  console.log(JSON.stringify(row));
}
