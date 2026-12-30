import { existsSync, readdirSync, readFileSync } from "node:fs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import { canonicalizeInternalHref } from "../src/lib/publicInternalHref.mjs";

const nginx = readFileSync("nginx.conf", "utf8");
const stale = [];
const missingMap = [];
let total = 0;
for (const slug of readdirSync("public/dish")) {
  const file = `public/dish/${slug}/index.html`;
  if (!existsSync(file)) continue;
  total += 1;
  const html = readFileSync(file, "utf8");
  const m = html.match(/href="([^"]+)"/);
  const href = m?.[1] || "";
  const path = `/dish/${slug}`;
  const mapped = nginx.includes(`    ${path}    `);
  if (!mapped) missingMap.push({ path, href });
  if (href.startsWith("/")) {
    const canon = canonicalizeInternalHref(href);
    if (canon && canon !== href) stale.push({ path, href, canon, mapped });
    else if (href.startsWith("/recipe/")) {
      const slugPart = href.slice("/recipe/".length);
      const winner = canonicalRecipeSlug(slugPart);
      if (winner !== slugPart) stale.push({ path, href, canon: `/recipe/${winner}`, mapped });
    }
  }
}
console.log({ total, stale: stale.length, missingMap: missingMap.length });
console.log("stale samples", stale.slice(0, 25));
console.log("missingMap samples", missingMap.slice(0, 25));
