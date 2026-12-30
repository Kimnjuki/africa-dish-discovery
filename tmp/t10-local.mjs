import { readFileSync, writeFileSync } from "node:fs";
import { indexableRecipes, parseCsv, toCsv } from "../scripts/lib-seo-worklist.mjs";
const dur = /^P(T?\d+[DHMS])+$/;
const date = (d) => /^\d{4}-\d{2}-\d{2}/.test(d) && !isNaN(Date.parse(d));
function check(path) {
  const html = readFileSync(`public${path}/index.html`, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g)].map((m) => m[0]);
  const nodes = blocks.map((b) => JSON.parse(b.replace(/^<script[^>]*>|<\/script>$/g, "")));
  const r = nodes.find((n) => n["@type"] === "Recipe"), c = nodes.find((n) => n["@type"] === "BreadcrumbList");
  const e = [], w = [];
  if (!r.name) e.push("name");
  if (!r.image?.length) e.push("image missing");
  else if (!r.image.every((u) => /^https:\/\//.test(u))) e.push("image url");
  for (const k of ["author", "datePublished", "description", "keywords", "recipeCategory", "recipeCuisine", "recipeIngredient", "recipeInstructions", "recipeYield", "totalTime"]) if (!r[k] || r[k].length === 0) w.push(k);
  if (!r.nutrition?.calories) w.push("nutrition.calories");
  else if (!r.recipeYield) e.push("nutrition without recipeYield");
  for (const k of ["prepTime", "cookTime", "totalTime"]) if (r[k] && !dur.test(r[k])) e.push(k);
  for (const k of ["datePublished", "dateModified"]) if (r[k] && !date(r[k])) e.push(k);
  if ((r.recipeInstructions || []).some((s) => s["@type"] !== "HowToStep" || !s.text)) e.push("step");
  const l = c?.itemListElement || [];
  if (l.length < 2 || l.some((x, i) => x.position !== i + 1 || !x.name || (i < l.length - 1 && !x.item))) e.push("breadcrumb");
  return { e, w, blocks };
}
const tally = {};
for (const i of indexableRecipes()) { const { e, w } = check(`/recipe/${i.slug}`); for (const k of [...e.map((x) => "E " + x), ...w.map((x) => "W " + x)]) tally[k] = (tally[k] || 0) + 1; }
console.log(tally);
const rows = parseCsv(readFileSync("tmp/t10-sample.csv", "utf8")).map((r) => {
  const { e, w } = check(r.url);
  return { url: r.url, schema_image: r.schema_image, breadcrumbs: r.breadcrumbs, ingredients: r.ingredients, steps: r.steps, shell_matches_app_and_visible_text: r.issues || "yes", local_check_errors: e.join("; ") || "none", missing_recommended: w.join("; ") || "none" };
});
writeFileSync("output/t10-rich-result-sample.csv", toCsv(rows));
const snip = rows.filter((r) => r.schema_image === "yes").slice(0, 5).flatMap((r) => check(r.url).blocks.filter((b) => /"@type":"(Recipe|BreadcrumbList)"/.test(b.slice(0, 140)))).join("\n");
writeFileSync("tmp/t10-snip.js", `(()=>{const cm=document.querySelector('.CodeMirror');const s=${JSON.stringify(snip)};if(cm?.CodeMirror){cm.CodeMirror.setValue(s);return 'cm'}const t=document.querySelector('textarea');return t?'ta':'none'})()`);

