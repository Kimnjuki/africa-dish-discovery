import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
import { RECIPE_SEO_ENRICHMENT } from "../src/lib/recipeSeoEnrichment.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(import.meta.dirname, "..");
const recipeDir = resolve(root, "public", "recipe");
const slugs = readdirSync(recipeDir);

const targets = process.argv.slice(2);
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function audit(slug) {
  const canon = canonicalRecipeSlug(slug);
  const file = resolve(recipeDir, canon, "index.html");
  if (!existsSync(file)) return { slug, canon, missing: true };
  const html = readFileSync(file, "utf8");
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
  const ingr = (html.match(/<h2>Ingredients<\/h2>\s*<ul>([\s\S]*?)<\/ul>/) || [])[1] || "";
  const steps = (html.match(/<h2>Method<\/h2>\s*<ol>([\s\S]*?)<\/ol>/) || [])[1] || "";
  const ctx = (html.match(/<h2>Cultural context<\/h2><p>([\s\S]*?)<\/p>/) || [])[1] || "";
  return {
    slug,
    canon,
    title,
    titleLen: title.length,
    desc,
    descLen: desc.length,
    override: Boolean(RECIPE_SEO_OVERRIDES[canon] || RECIPE_SEO_OVERRIDES[slug]),
    enrichment: Boolean(RECIPE_SEO_ENRICHMENT[canon] || RECIPE_SEO_ENRICHMENT[slug]),
    faqInShell: /FAQPage/.test(html),
    ingredients: (ingr.match(/<li>/g) || []).length,
    ingredientList: [...ingr.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]).join(" | "),
    steps: (steps.match(/<li/g) || []).length,
    contextChars: ctx.length,
    nutrition: /NutritionInformation/.test(html),
    image: (html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1] || "",
  };
}

function find(term) {
  const t = term.toLowerCase();
  return slugs.filter((s) => s.includes(t));
}

const out = {};
for (const arg of targets) {
  if (arg.startsWith("?")) out[arg] = find(arg.slice(1));
  else out[arg] = audit(arg);
}
const json = JSON.stringify(out, null, 2);
if (process.env.OUT) writeFileSync(process.env.OUT, json);
console.log(json);
