import { existsSync, readdirSync, readFileSync } from "node:fs";
import pg from "pg";
import { canonicalRecipeSlug, RECIPE_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";
import { ATLAS_WINNER_CLUSTERS } from "../src/lib/atlasSeo.mjs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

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
const { rows } = await client.query(`select slug, status, noindex, country, name from recipes where slug is not null`);
await client.end();

const published = rows.filter((r) => r.status === "published" && r.noindex !== true);
const publishedCanon = new Set(published.map((r) => canonicalRecipeSlug(r.slug)));
const shells = new Set(readdirSync("public/recipe"));
const missingShells = [...publishedCanon].filter((s) => !shells.has(s));
console.log("published", published.length, "canonical", publishedCanon.size, "shells", shells.size);
console.log("published missing shells", missingShells.length, missingShells.slice(0, 40));

const redirectMap = new Map(SOFT404_PATH_REDIRECTS);
const badAlias = [];
for (const [loser, winner] of RECIPE_ALIAS_PAIRS) {
  if (!publishedCanon.has(winner) && !shells.has(winner)) {
    badAlias.push({ loser, winner, redirect: redirectMap.get(`/recipe/${winner}`) || redirectMap.get(`/recipe/${loser}`) || null });
  }
}
console.log("alias winners without published shell", badAlias.length);
console.log(badAlias.slice(0, 50));

const atlasSlugs = [];
for (const c of ATLAS_WINNER_CLUSTERS) {
  atlasSlugs.push(c.winner.slug, ...c.satellites.map((s) => s.slug));
}
for (const slug of atlasSlugs) {
  const canon = canonicalRecipeSlug(slug);
  if (!shells.has(canon)) console.log("atlas missing", slug, "->", canon, "published", publishedCanon.has(canon));
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${name.name}`;
    if (name.isDirectory()) walk(p, acc);
    else if (name.name.endsWith(".html")) acc.push(p);
  }
  return acc;
}
const html = walk("public").filter((f) => !f.includes("/dish/") && !f.includes("/story/"));
const badLinks = new Map();
for (const file of html) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/href="(?:https:\/\/www\.ladhaquest\.com)?(\/recipe\/[^"#?]+)"/g)) {
    const path = decodeURIComponent(m[1]);
    const slug = path.slice("/recipe/".length).replace(/\/$/, "");
    const canon = canonicalRecipeSlug(slug);
    const redir = redirectMap.get(path) || redirectMap.get(`/recipe/${slug}`) || redirectMap.get(`/recipe/${canon}`);
    if (slug !== canon) {
      const key = `${path} alias-> ${canon}`;
      badLinks.set(key, (badLinks.get(key) || 0) + 1);
    } else if (!shells.has(canon) && !redir) {
      const key = `${path} 404`;
      badLinks.set(key, (badLinks.get(key) || 0) + 1);
    } else if (!shells.has(canon) && redir) {
      const key = `${path} 301-> ${redir}`;
      badLinks.set(key, (badLinks.get(key) || 0) + 1);
    }
  }
}
console.log("indexable html bad recipe links", badLinks.size);
console.log([...badLinks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60));
