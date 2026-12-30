import { readFileSync } from "node:fs";
import pg from "pg";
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
const xml = readFileSync("public/sitemap-recipes.xml", "utf8");
const slugs = [...xml.matchAll(/\/recipe\/([^<]+)/g)].map((m) => decodeURIComponent(m[1]));
const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const { rows } = await client.query(
  `select slug, status, noindex from recipes where slug is not null`
);
await client.end();
const publishedCanon = new Set(
  rows
    .filter((r) => r.status === "published" && r.noindex !== true)
    .map((r) => canonicalRecipeSlug(r.slug))
);
const missing = slugs.filter((s) => !publishedCanon.has(s) && !publishedCanon.has(canonicalRecipeSlug(s)));
console.log("sitemap recipes", slugs.length, "not published canonical", missing.length);
console.log(missing.slice(0, 50));
