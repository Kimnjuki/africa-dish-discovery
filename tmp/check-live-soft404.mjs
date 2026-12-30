import { readFileSync } from "node:fs";
import pg from "pg";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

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
const { rows } = await client.query(
  `select slug from recipes where slug is not null and status='published' and coalesce(noindex,false)=false`
);
await client.end();
const published = new Set(rows.map((r) => canonicalRecipeSlug(r.slug)));
const bad = [];
for (const [from, to] of SOFT404_PATH_REDIRECTS) {
  if (!from.startsWith("/recipe/")) continue;
  const slug = from.slice(8);
  if (slug.endsWith("/")) continue;
  if (published.has(slug) || published.has(canonicalRecipeSlug(slug)) && canonicalRecipeSlug(slug) === slug) {
    bad.push([from, to]);
  }
}
console.log("published recipe URLs still redirected", bad.length);
console.log(bad.slice(0, 30));
