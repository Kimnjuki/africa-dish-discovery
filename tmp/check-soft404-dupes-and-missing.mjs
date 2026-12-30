import { existsSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const seen = new Map();
const dupes = [];
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (seen.has(from) && seen.get(from) !== to) dupes.push({ from, first: seen.get(from), later: to });
  seen.set(from, to);
}
console.log("dupes with different targets", dupes.length, dupes.slice(0, 20));

const missing = [];
const chains = [];
for (const [from, to] of seen) {
  if (seen.has(to) && seen.get(to) !== to) chains.push({ from, to, next: seen.get(to) });
  if (to.startsWith("/recipe/")) {
    const slug = to.slice(8);
    if (!existsSync(`public/recipe/${slug}/index.html`)) missing.push({ from, to });
  } else if (to.startsWith("/country/")) {
    const slug = to.slice(9);
    if (!existsSync(`public/country/${slug}/index.html`)) missing.push({ from, to, kind: "country" });
  } else if (to === "/countries" && !existsSync("public/countries/index.html")) {
    missing.push({ from, to });
  }
}
console.log("chains", chains.length, chains.slice(0, 20));
console.log("missing dest shells", missing.length, missing.slice(0, 30));
