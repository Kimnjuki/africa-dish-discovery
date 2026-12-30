import { writeFileSync } from "node:fs";
import {
  SOFT404_HARD_NOT_FOUND,
  SOFT404_PATH_REDIRECTS,
} from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const extra = [
  ["/recipe/ugali-kenya", "/country/kenya"],
  ["/recipe/ugali-ke", "/recipe/ugali-na-samaki"],
  ["/dish/ugali-kenya", "/country/kenya"],
  ["/dish/ugali-ke", "/recipe/ugali-na-samaki"],
  ["/story/ugali-kenya", "/country/kenya"],
  ["/story/ugali-ke", "/recipe/ugali-na-samaki"],
  ["/recipe/morsik-kenya", "/country/kenya"],
  ["/dish/morsik-kenya", "/country/kenya"],
  ["/story/morsik-kenya", "/country/kenya"],
  ["/recipe/fufu-and-egusi-soup", "/country/nigeria"],
  ["/recipe/fufu-and-egusi-soup-nigeria", "/country/nigeria"],
  ["/dish/fufu-and-egusi-soup", "/country/nigeria"],
  ["/story/fufu-and-egusi-soup", "/country/nigeria"],
  ["/recipe/fritter-de-nere-benin", "/country/benin"],
  ["/recipe/fritter-de-néré-benin", "/country/benin"],
  ["/dish/fritter-de-nere-benin", "/country/benin"],
  ["/story/fritter-de-nere-benin", "/country/benin"],
  ["/recipe/kokonte-togo", "/country/togo"],
  ["/recipe/kokonté-togo", "/country/togo"],
  ["/dish/kokonte-togo", "/country/togo"],
  ["/story/kokonte-togo", "/country/togo"],
  ["/recipe/pure-de-platano-verde-equatorial-guinea", "/country/equatorial-guinea"],
  ["/recipe/puré-de-plátano-verde-equatorial-guinea", "/country/equatorial-guinea"],
  ["/dish/pure-de-platano-verde-equatorial-guinea", "/country/equatorial-guinea"],
  ["/story/pure-de-platano-verde-equatorial-guinea", "/country/equatorial-guinea"],
  ["/recipe/ahi-crudo-on-taameya", "/country/egypt"],
  ["/recipe/ahi-crudo-on-taameya-egypt-mina", "/country/egypt"],
  ["/recipe/black-tahina", "/country/egypt"],
  ["/recipe/black-tahina-egypt-mina", "/country/egypt"],
  ["/recipe/tahina", "/country/egypt"],
  ["/recipe/tahina-egypt-mina", "/country/egypt"],
  ["/recipe/mandazi", "/recipe/mandazi-ke"],
  ["/dish/mandazi", "/recipe/mandazi-ke"],
  ["/story/mandazi", "/recipe/mandazi-ke"],
  ["/recipe/harira", "/recipe/harira-soup"],
  ["/dish/harira", "/recipe/harira-soup"],
  ["/story/harira", "/recipe/harira-soup"],
  ["/recipe/egyptian-koshari", "/recipe/koshari"],
  ["/recipe/chakalaka", "/recipe/chakalaka-south-africa"],
  ["/recipe/shiro", "/recipe/shiro-wat-ethiopia"],
  ["/recipe/misir-wot", "/recipe/misir-wat-ethiopia"],
  ["/recipe/sukuma-wiki", "/recipe/sukuma-wiki-kenya"],
  ["/recipe/puff-puff-african-doughnuts", "/recipe/puff-puff"],
  ["/recipe/urojo-zanzibar-mix-tanzania", "/recipe/urojo-tanzania"],
  ["/recipe/pweza-wa-nazi-tanzania", "/recipe/pweza-wa-nazi-octopus-zanzibar"],
  ["/recipe/pilau-tanzania", "/recipe/pilau"],
  ["/dish/pilau-tanzania", "/recipe/pilau"],
  ["/story/pilau-tanzania", "/recipe/pilau"],
];

const next = new Map(SOFT404_PATH_REDIRECTS);
for (const [from, to] of extra) next.set(from, to);

for (const [from, to] of [...next.entries()]) {
  if (!String(to).startsWith("/recipe/")) continue;
  const destSlug = to.slice("/recipe/".length);
  const canon = canonicalRecipeSlug(destSlug) || destSlug;
  if (canon !== destSlug) next.set(from, `/recipe/${canon}`);
}

for (const [from, to] of extra) next.set(from, to);

const redirectLines = [...next.entries()]
  .map(([from, to]) => `  [${JSON.stringify(from)}, ${JSON.stringify(to)}],`)
  .join("\n");
const hardLines = SOFT404_HARD_NOT_FOUND.map((p) => `  ${JSON.stringify(p)},`).join("\n");

const out = `/**
 * GSC Soft 404 sources that need an explicit one-hop 301 (truncations, orphans).
 * Kept outside the prerender-generated dish map so deploy fixes don't wait on a
 * full Supabase prerender run.
 *
 * Published African recipes keep a 200 /recipe/{slug} URL. Unpublished missing
 * national dishes 301 to the same-country hub. Cross-country collapses are not
 * used for live catalog URLs.
 *
 * @type {Array<[string, string]>} [fromPath, toPath]
 */
export const SOFT404_PATH_REDIRECTS = [
${redirectLines}
];

/**
 * Paths that should hard-404 (no close replacement). Prefer real 404/410 over
 * a 200 + noindex homepage shell (Google Soft 404 / crawled-not-indexed).
 * @type {string[]}
 */
export const SOFT404_HARD_NOT_FOUND = [
${hardLines}
];
`;

writeFileSync("src/lib/soft404PathRedirects.mjs", out);
console.log("soft404 redirects", next.size);
