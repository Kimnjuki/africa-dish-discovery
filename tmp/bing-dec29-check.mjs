// Compare the prerendered description with what the React app will render, for every published recipe.
import { existsSync, readFileSync } from "node:fs";
import { resolveRecipeSeo, RECIPE_SEO_OVERRIDES } from "../src/lib/recipeSeoOverrides.mjs";
import { completeRecipeDescription, recipeFactsFromShell } from "../src/lib/seoDescription.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const shells = process.argv.includes("--shells");
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const rows = [];
for (let from = 0; ; from += 1000) {
  const r = await fetch(`${url}/rest/v1/recipes?select=slug,name,country,summary,brief_description,prep_time,prep_time_minutes,cook_time,cook_time_minutes,servings,calories,steps&status=eq.published&noindex=eq.false&order=slug`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + 999}` },
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  const page = await r.json();
  rows.push(...page);
  if (page.length < 1000) break;
}
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const n = { total: 0, lt120: 0, "120-149": 0, "150-160": 0, gt160: 0, notIdempotent: 0, shellMismatch: 0, noPunct: 0 };
const low = [], bad = [], sample = [];
for (const row of rows) {
  const slug = canonicalRecipeSlug(row.slug);
  const seo = resolveRecipeSeo({ slug, name: row.name, country: row.country, summary: row.summary, briefDescription: row.brief_description, recipe: row });
  const d = seo.description, L = d.length;
  n.total++;
  n[L < 120 ? "lt120" : L < 150 ? "120-149" : L <= 160 ? "150-160" : "gt160"]++;
  if (L < 150 || L > 160) low.push(`${L} ${slug} | ${d}`);
  if (!/[.!?…)]$/.test(d)) { n.noPunct++; bad.push(`punct ${slug} | ${d}`); }
  const file = `public/recipe/${slug}/index.html`;
  if (existsSync(file)) {
    const html = readFileSync(file, "utf8");
    const again = completeRecipeDescription({ text: d, name: row.name, country: row.country, facts: recipeFactsFromShell(html), curated: seo.overridden });
    if (again !== d) { n.notIdempotent++; bad.push(`again ${slug}\n   ${d}\n   ${again}`); }
    if (shells) {
      const m = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
      if (m !== d) { n.shellMismatch++; bad.push(`shell ${slug}\n   app   ${d}\n   shell ${m}`); }
    }
  }
  if (n.total % 97 === 0) sample.push(`${L} ${slug} | ${d}`);
}
console.log(n);
console.log("-- outside 150-160\n" + low.slice(0, 40).join("\n"));
console.log("-- problems\n" + bad.slice(0, 15).join("\n"));
console.log("-- sample\n" + sample.join("\n"));
const long = Object.entries(RECIPE_SEO_OVERRIDES).filter(([, v]) => v.title.length > 60 || v.description.length > 160);
console.log("-- overrides too long", long.map(([k, v]) => `${k} ${v.title.length}/${v.description.length}`));
const reported = ["biltong-south-africa", "cassava-leaves-uganda", "chapati", "gomen-ethiopia", "matoke-uganda", "slaai-eswatini", "sweet-potatoes-uganda", "abula-nigeria", "boerewors-south-africa", "ingoho-luhya-chicken-kenya", "chin-chin-nigeria"];
console.log("-- reported", reported.map((s) => `${s} ${RECIPE_SEO_OVERRIDES[s]?.description.length}`));
