import { existsSync, readFileSync } from "node:fs";
import pg from "pg";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const missing = [
  "eba-nigeria",
  "sukuma-wiki-kenyan-collards",
  "pepesup-equatorial-guinea",
  "moul-south-sudan",
  "pepesup-gabon",
  "ifisashi-peanut-greens-zambia",
  "cachupa-rica-cape-verde",
  "chambo-ya-kuuka-malawi",
  "firfir-chechebsa-ethiopia-eritrea",
  "kaimati-mahamri-breakfast-kenya-tanzania",
  "sambos",
];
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
  `select slug, status, noindex, is_african, continent, country from recipes where slug = any($1)`,
  [missing]
);
await client.end();
const sitemap = readFileSync("public/sitemap-recipes.xml", "utf8");
for (const slug of missing) {
  const row = rows.find((r) => r.slug === slug);
  console.log({
    slug,
    row,
    canon: canonicalRecipeSlug(slug),
    inSitemap: sitemap.includes(`/recipe/${slug}<`),
    shell: existsSync(`public/recipe/${slug}/index.html`),
  });
}
