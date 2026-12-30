import { readFileSync } from "node:fs";
import pg from "pg";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug, RECIPE_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    })
);
const slugs = [
  "palm-wine-cameroon",
  "palm-wine-gabon",
  "poisson-a-l-etouffee-gabon",
  "dolo-burkina-faso",
  "fruta-pao-assada-sao-tome-and-principe",
  "fruta-pão-assada-sao-tome-and-principe",
  "banana-sao-tome-and-principe",
];
const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows } = await client.query(
  "select slug, status, noindex, country from recipes where slug = any($1)",
  [slugs]
);
await client.end();
console.log(rows);
const map = new Map(SOFT404_PATH_REDIRECTS);
const aliases = new Map(RECIPE_ALIAS_PAIRS);
for (const s of slugs) {
  console.log(s, {
    canon: canonicalRecipeSlug(s),
    alias: aliases.get(s) || null,
    soft: map.get(`/recipe/${s}`) || null,
  });
}

const published = new Set();
