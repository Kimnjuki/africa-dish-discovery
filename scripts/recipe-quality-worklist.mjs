/**
 * Dry run of the publish gate over every indexable recipe. Changes nothing.
 * Usage: node scripts/recipe-quality-worklist.mjs
 * Optional inputs: output/search-traffic.json, output/recipe-photos-not-showing-the-dish-*.csv
 */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { evaluatePublishGate, gateList, methodKey, namedSources, quantityShare } from "../src/lib/publishGate.mjs";
import { recipePhotoCredit } from "../src/lib/recipePhotoCredits.mjs";
import { indexableRecipes, parseCsv, pathOf, root, searchTraffic, toCsv } from "./lib-seo-worklist.mjs";

const out = resolve(root, "output");
mkdirSync(out, { recursive: true });
const items = indexableRecipes();
const traffic = searchTraffic();

const wrongFile = readdirSync(out).filter((f) => /^recipe-photos-not-showing-the-dish-.*\.csv$/.test(f)).sort().pop();
const wrong = new Map(wrongFile ? parseCsv(readFileSync(resolve(out, wrongFile), "utf8")).map((r) => [pathOf(r.Page), r["What the photo file is"]]) : []);
const norm = (s) => String(s).toLowerCase().replace(/[\s_]+/g, " ");
function stillWrong(path, recipe) {
  const credit = recipePhotoCredit(recipe);
  if (!wrong.has(path) || !credit) return false;
  let file = credit.source.split("File:")[1] || "";
  try { file = decodeURIComponent(file); } catch { /* keep raw */ }
  return norm(file) === norm(wrong.get(path));
}

const groups = new Map();
for (const { slug, recipe } of items) {
  const k = methodKey(recipe.steps);
  groups.set(k, [...(groups.get(k) || []), slug]);
}
const groupId = new Map([...groups.values()].filter((g) => g.length > 1).map((g, i) => [g, `G${i + 1}`]));

const CONTENT = new Set(["few_steps", "few_ingredients", "missing_quantities", "duplicate_method", "outline_method", "generic_method"]);
const SIMPLE = /drink|beverage|condiment|sauce|staple|porridge|side/i;

const rows = items.map(({ slug, recipe }) => {
  const path = `/recipe/${slug}`;
  const g = groups.get(methodKey(recipe.steps));
  const t = traffic.get(path) || { clicks: 0, impressions: 0 };
  const gate = evaluatePublishGate(recipe, { duplicateMethod: g.length > 1, wrongImage: stillWrong(path, recipe), hasTraffic: t.clicks > 0 });
  const content = gate.failures.filter((f) => CONTENT.has(f));
  const simple = content.length > 0 && content.every((f) => f.startsWith("few_")) && SIMPLE.test(recipe.category || "");
  let action = "keep";
  if (!gate.pass) {
    if (t.clicks > 0) action = "keep_and_fix_first";
    else if (simple) action = "review_as_simple_exception";
    else if (content.length) action = "noindex_until_rewritten";
    else action = "noindex_until_sourced_or_rephotographed";
  }
  return {
    slug, name: recipe.name, country: recipe.country, category: recipe.category || "",
    steps: gateList(recipe.steps).length,
    ingredients: gateList(recipe.ingredients).length,
    quantity_share: quantityShare(recipe.ingredients).toFixed(2),
    identical_method_group: groupId.get(g) || "",
    search_clicks: t.clicks, search_impressions: t.impressions,
    named_sources: namedSources(recipe.history_sources).length,
    failures: gate.failures.join(" "),
    content_only_result: content.length ? "fail" : "pass",
    proposed_action: action,
    rewrite_batch: "", reviewer: "", approved: "",
    _content: content.length,
  };
});

// Recipes with traffic first, then the weakest content. At most 25 per batch.
const queue = rows.filter((r) => r._content && r.proposed_action !== "review_as_simple_exception")
  .sort((a, b) => b.search_clicks - a.search_clicks || b.search_impressions - a.search_impressions || b._content - a._content || a.country.localeCompare(b.country) || a.slug.localeCompare(b.slug));
queue.forEach((r, i) => { r.rewrite_batch = Math.floor(i / 25) + 1; });
rows.sort((a, b) => (a.rewrite_batch || 999) - (b.rewrite_batch || 999) || (a.proposed_action === "keep") - (b.proposed_action === "keep") || b.search_clicks - a.search_clicks || a.slug.localeCompare(b.slug));

const count = (f) => { const c = {}; for (const r of rows) for (const k of f(r)) c[k] = (c[k] || 0) + 1; return c; };
const summary = {
  indexable_recipes: rows.length,
  traffic_data: existsSync(resolve(out, "search-traffic.json")),
  failures: count((r) => r.failures.split(" ").filter(Boolean)),
  actions: count((r) => [r.proposed_action]),
  content_only: count((r) => [r.content_only_result]),
  rewrite_batches: Math.ceil(queue.length / 25),
};
writeFileSync(resolve(out, "t02-recipe-quality-worklist.csv"), toCsv(rows.map(({ _content, ...r }) => r)));
writeFileSync(resolve(out, "t02-recipe-quality-summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
