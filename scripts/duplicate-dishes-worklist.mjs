/**
 * Dry run: groups indexable recipes that share a dish name and recommends what to do. Changes nothing.
 * Usage: node scripts/duplicate-dishes-worklist.mjs
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluatePublishGate, gateList, namedSources, quantityShare } from "../src/lib/publishGate.mjs";
import { recipePhotoCredit } from "../src/lib/recipePhotoCredits.mjs";
import { indexableRecipes, redirects, root, searchTraffic, toCsv } from "./lib-seo-worklist.mjs";

const fold = (s) => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const loose = (s) => fold(s).replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

const SKIP = new Set("fresh dried ground chopped sliced diced minced large small medium cup cups tablespoon tablespoons teaspoon teaspoons tbsp tsp grams gram litre liter liters litres taste optional pieces piece with into about whole finely cloves clove handful bunch pinch salt water oil vegetable cooking serving frying grated crushed peeled cubed ripe plus more extra thinly roughly finely cut can tin leaves leaf powder powdered red green white yellow black hot cold warm boiling".split(" "));
const STOP = new Set("until with into then that this from about minutes minute heat cook add stir over medium until them they have when while each well serve remove place using until for and the".split(" "));
const tokens = (lines, skip) => new Set(fold(lines.join(" ")).match(/[a-z]{3,}/g)?.filter((w) => !skip.has(w)).map((w) => w.replace(/(ies)$/, "y").replace(/(oes|ches|shes)$/, (m) => m.slice(0, -2)).replace(/([^s])s$/, "$1")) || []);
const jaccard = (a, b) => { const i = [...a].filter((x) => b.has(x)).length; const u = a.size + b.size - i; return u ? i / u : 1; };

const traffic = searchTraffic();
// Pages that other URLs already redirect to, or that hand-written content links to, are costlier to move.
const anchored = new Map();
const anchor = (slug, w) => anchored.set(slug, (anchored.get(slug) || 0) + w);
for (const [from, to] of redirects()) if (from.startsWith("/recipe/") && to.startsWith("/recipe/")) anchor(to.slice(8), 1);
for (const f of ["index.html", ...["src/lib", "src/data"].flatMap((d) => readdirSync(resolve(root, d)).filter((n) => /\.(mjs|ts)$/.test(n) && !/Aliases|Redirect|Credits|Overrides|Enrichment/i.test(n)).map((n) => `${d}/${n}`))]) {
  for (const m of readFileSync(resolve(root, f), "utf8").matchAll(/\/recipe\/([a-z0-9-]+)/g)) anchor(m[1], 1);
}
const items = indexableRecipes().map((i) => {
  const r = i.recipe;
  const t = traffic.get(`/recipe/${i.slug}`) || { clicks: 0, impressions: 0 };
  const ing = gateList(r.ingredients), steps = gateList(r.steps);
  const quality = quantityShare(r.ingredients) * 3 + Math.min(steps.length, 10) / 5 + Math.min(ing.length, 12) / 6 +
    (recipePhotoCredit(r) ? 2 : 0) + Math.min(namedSources(r.history_sources).length, 2) + (r.history ? 1 : 0) - evaluatePublishGate(r).failures.length + Math.min(anchored.get(i.slug) || 0, 6);
  return { ...i, t, ing, steps, quality, it: tokens(ing, SKIP), st: tokens(steps, STOP), exact: String(i.schema.name).toLowerCase().trim() };
});

const groups = new Map();
for (const i of items) { const k = loose(i.schema.name) || i.exact; groups.set(k, [...(groups.get(k) || []), i]); }
const dups = [...groups].filter(([, g]) => g.length > 1)
  .sort(([a, x], [b, y]) => (b === "koose") - (a === "koose") || y.length - x.length || a.localeCompare(b));

const rows = [];
const tally = {};
for (const [key, g] of dups) {
  g.sort((a, b) => b.t.clicks - a.t.clicks || b.quality - a.quality || a.slug.length - b.slug.length || a.slug.localeCompare(b.slug));
  const countries = [...new Set(g.map((i) => i.recipe.country))];
  const sameCountry = countries.length === 1;
  const exact = new Set(g.map((i) => i.exact)).size === 1;
  let ingSum = 0, stepSum = 0, n = 0;
  for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) { ingSum += jaccard(g[a].it, g[b].it); stepSum += jaccard(g[a].st, g[b].st); n++; }
  const ingSim = ingSum / n, stepSim = stepSum / n;

  const labelled = g.some((i) => /\((vegetarian|vegan|vegetable|meat|fish|chicken|beef|lamb)/i.test(i.schema.name) || /-(vegetable|vegetarian|vegan)-/.test(i.slug));
  const repeated = countries.filter((c) => g.filter((i) => i.recipe.country === c).length > 1);

  let rec, why;
  if (sameCountry && labelled) [rec, why] = ["review_then_merge_or_rename", "Same dish and country, but one page is labelled as a variation. Rename it clearly or merge."];
  else if (sameCountry && ingSim >= 0.3) [rec, why] = ["merge", "Same dish from the same country with overlapping ingredients."];
  else if (sameCountry) [rec, why] = ["review_then_merge_or_rename", "Same name and country but different ingredients. Merge, or rename one so the difference is clear."];
  else if (ingSim >= 0.5) [rec, why] = ["merge", "Ingredients largely match across countries. Keep one page that lists every country."];
  else if (ingSim < 0.25 && stepSim < 0.3) [rec, why] = ["keep_as_variants", "Ingredients and method differ. Keep separate, add the country to title, H1 and description, and cross-link."];
  else [rec, why] = ["review", "Partial overlap. Someone who knows the dish should decide whether these are distinct variants."];
  if (!sameCountry && repeated.length) why += ` ${repeated.join(", ")} has more than one page here; merge those first.`;
  tally[rec] = (tally[rec] || 0) + 1;

  g.forEach((i, idx) => rows.push({
    group: key, group_size: g.length, match: exact ? "exact_name" : "near_name",
    recommendation: rec, reason: why,
    ingredient_overlap: ingSim.toFixed(2), method_overlap: stepSim.toFixed(2),
    countries: countries.join("; "),
    url: `/recipe/${i.slug}`,
    role: rec === "merge" ? (idx ? "redirect_301" : "canonical") : rec === "keep_as_variants" ? "variant" : idx ? "candidate" : "preferred_candidate",
    redirect_to: rec === "merge" && idx ? `/recipe/${g[0].slug}` : "",
    name: i.schema.name, country: i.recipe.country,
    country_in_title: fold(i.title).includes(fold(i.recipe.country)) ? "yes" : "no",
    search_clicks: i.t.clicks, search_impressions: i.t.impressions,
    steps: i.steps.length, ingredients: i.ing.length, quantity_share: quantityShare(i.recipe.ingredients).toFixed(2),
    existing_links_and_redirects: anchored.get(i.slug) || 0,
    credited_photo: recipePhotoCredit(i.recipe) ? "yes" : "no",
    summary: i.recipe.summary || "",
    ingredient_list: i.ing.join(" | "),
    owner_decision: "",
  }));
}
mkdirSync(resolve(root, "output"), { recursive: true });
writeFileSync(resolve(root, "output/duplicate-dishes.csv"), toCsv(rows));
const exactGroups = new Map();
for (const i of items) exactGroups.set(i.exact, (exactGroups.get(i.exact) || 0) + 1);
const ex = [...exactGroups.values()].filter((c) => c > 1);
console.log({ exact_groups: ex.length, exact_urls: ex.reduce((a, b) => a + b, 0), all_groups: dups.length, all_urls: rows.length, tally, redirects: rows.filter((r) => r.redirect_to).length });
