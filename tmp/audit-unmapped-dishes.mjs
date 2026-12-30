import { existsSync, readdirSync, readFileSync } from "node:fs";
import { canonicalizeInternalHref } from "../src/lib/publicInternalHref.mjs";

const nginx = readFileSync("nginx.conf", "utf8");
const missing = [];
for (const slug of readdirSync("public/dish")) {
  const file = `public/dish/${slug}/index.html`;
  if (!existsSync(file)) continue;
  const path = `/dish/${slug}`;
  if (nginx.includes(`    ${path}    `)) continue;
  const html = readFileSync(file, "utf8");
  const href = html.match(/href="([^"]+)"/)?.[1] || html.match(/url=([^"]+)/)?.[1] || "";
  const canon = canonicalizeInternalHref(href.startsWith("http") || href.startsWith("/") ? href : `/${href}`);
  const recipeSlug = canon.startsWith("/recipe/") ? canon.slice(8) : "";
  const recipeShell = recipeSlug ? existsSync(`public/recipe/${recipeSlug}/index.html`) : false;
  missing.push({ path, href, canon, recipeShell, country: canon.startsWith("/country/") });
}
const noShell = missing.filter((m) => !m.recipeShell && !m.country);
console.log("unmapped", missing.length, "target missing shell", noShell.length);
console.log("unmapped with recipe shell", missing.filter((m) => m.recipeShell).length);
console.log("noShell samples", noShell.slice(0, 30));
console.log("mapped check egyptian", nginx.includes("    /dish/egyptian-koshari    "));
console.log("soft404 egyptian dish", nginx.includes("/dish/egyptian-koshari"));
