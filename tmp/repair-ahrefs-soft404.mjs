/**
 * Restore published recipe URLs that stale soft-404 maps still 301 away,
 * retarget unpublished cross-country collapses to the same-country hub,
 * and 301 unmapped draft *-egypt-mina URLs to /country/egypt.
 */
import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";
import {
  SOFT404_HARD_NOT_FOUND,
  SOFT404_PATH_REDIRECTS,
} from "../src/lib/soft404PathRedirects.mjs";
import {
  canonicalRecipeSlug,
  RECIPE_SITEMAP_EXCLUDES,
} from "../src/lib/recipeSlugAliases.mjs";
import { INDEXABLE_AFRICAN_COUNTRY_SLUGS } from "../src/lib/countryCanonical.mjs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows } = await client.query(`
  select slug, status, noindex
  from recipes
  where slug is not null
`);
await client.end();

const published = new Set(
  rows.filter((r) => r.status === "published" && r.noindex !== true).map((r) => r.slug)
);
const minaDrafts = rows
  .filter((r) => r.slug.endsWith("-egypt-mina") && !published.has(r.slug))
  .map((r) => r.slug);

const countrySuffixes = [...INDEXABLE_AFRICAN_COUNTRY_SLUGS].sort((a, b) => b.length - a.length);
function countryFromSlug(slug) {
  for (const country of countrySuffixes) {
    if (slug === country || slug.endsWith(`-${country}`)) return country;
  }
  return null;
}

function isLivePublicSlug(slug) {
  return published.has(slug) && canonicalRecipeSlug(slug) === slug && !RECIPE_SITEMAP_EXCLUDES.has(slug);
}

const next = new Map();
for (const [from, to] of SOFT404_PATH_REDIRECTS) next.set(from, to);

let restored = 0;
let retargeted = 0;
let minaAdded = 0;

for (const [from, to] of [...next.entries()]) {
  const m = from.match(/^\/(recipe|dish|story)\/(.+)$/);
  if (!m) continue;
  const kind = m[1];
  const slug = m[2];
  if (slug.endsWith("/")) continue;
  if (!isLivePublicSlug(slug)) continue;

  if (kind === "recipe") {
    if (to === `/recipe/${slug}`) continue;
    next.delete(from);
    restored += 1;
  } else if (to !== `/recipe/${slug}`) {
    next.set(from, `/recipe/${slug}`);
    restored += 1;
  }
}

for (const [from, to] of [...next.entries()]) {
  const m = from.match(/^\/(recipe|dish|story)\/(.+)$/);
  if (!m) continue;
  const slug = m[2].replace(/\/$/, "");
  if (isLivePublicSlug(slug)) continue;
  if (!to.startsWith("/recipe/")) continue;
  const dest = to.slice("/recipe/".length);
  const srcCountry = countryFromSlug(slug);
  const destCountry = countryFromSlug(dest);
  if (srcCountry && destCountry && srcCountry !== destCountry) {
    next.set(from, `/country/${srcCountry}`);
    retargeted += 1;
  }
}

for (const slug of minaDrafts) {
  if (RECIPE_SITEMAP_EXCLUDES.has(slug) || canonicalRecipeSlug(slug) !== slug) continue;
  for (const kind of ["recipe", "dish", "story"]) {
    const from = `/${kind}/${slug}`;
    if (next.get(from) !== "/country/egypt") {
      next.set(from, "/country/egypt");
      minaAdded += 1;
    }
  }
}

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
console.log(
  JSON.stringify(
    {
      redirects: next.size,
      restoredLiveUrls: restored,
      retargetedCrossCountry: retargeted,
      minaRedirectsAdded: minaAdded,
      minaDrafts: minaDrafts.length,
    },
    null,
    2
  )
);
