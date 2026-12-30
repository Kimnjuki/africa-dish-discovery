// Reads the structured data in every published recipe page plus the DB row behind it.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const u = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, k = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, h = { apikey: k, Authorization: `Bearer ${k}` };
const all = async (p) => { const o = []; for (let f = 0; ; f += 500) { const r = await fetch(`${u}/rest/v1/${p}&offset=${f}&limit=500`, { headers: h }); const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j)); o.push(...j); if (j.length < 500) return o; } };
const R = await all("recipes?select=*&status=eq.published&order=id");
writeFileSync("tmp/recipes-full.json", JSON.stringify(R));
const ascii = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const txt = (i) => (typeof i === "string" ? i : i?.display || i?.text || i?.name || i?.item || "").trim();
const stp = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const words = (s) => (s.match(/\p{L}[\p{L}'’-]*/gu) || []).length;
const F = ["name", "image", "description", "keywords", "nutrition", "prepTime", "cookTime", "totalTime", "recipeYield", "recipeInstructions", "recipeIngredient", "recipeCategory", "recipeCuisine", "author", "aggregateRating"];
const miss = {}, rows = [];
for (const r of R) {
  const f = [r.slug, ascii(r.slug)].map((s) => `public/recipe/${s}/index.html`).filter(existsSync).pop();
  let s = null; if (f) for (const m of readFileSync(f, "utf8").matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) { try { const j = JSON.parse(m[1]); if (j["@type"] === "Recipe") s = j; } catch {} }
  const ing = Array.isArray(r.ingredients) ? r.ingredients.map(txt) : [], st = Array.isArray(r.steps) ? r.steps.map(stp) : [];
  const o = { slug: r.slug, name: r.name, country: r.country, hidden: r.noindex, shell: !!f, ing: ing.filter(Boolean).length, blankIng: ing.filter((x) => !x).length, noQty: ing.filter((x) => x && !/\d|½|¼|¾|⅓|⅔|taste|pinch|handful|needed|garnish|serv/i.test(x)).length, steps: st.filter(Boolean).length, words: words(st.join(" ")), category: r.category, rights: r.content_rights_status, dbTimes: [r.prep_time_minutes, r.cook_time_minutes, r.total_time_minutes, r.prep_time, r.cook_time], cal: r.calories, macros: [r.protein, r.carbs, r.fats], missing: [] };
  for (const x of F) { const v = s?.[x]; const empty = v == null || v === "" || (Array.isArray(v) && (!v.length || v.every((e) => !e || (e["@type"] && !String(e.text || "").trim())))); if (empty) o.missing.push(x); }
  if (s) { o.sPrep = s.prepTime; o.sCook = s.cookTime; o.sTotal = s.totalTime; o.cuisine = s.recipeCuisine; o.sCat = s.recipeCategory; o.kw = (s.keywords || "").split(", ").length; o.author = s.author?.["@type"] + ":" + s.author?.name; o.nut = s.nutrition; o.sIng = (s.recipeIngredient || []).length; o.sBlank = (s.recipeIngredient || []).filter((x) => !String(x).trim()).length; o.sSteps = (s.recipeInstructions || []).length; }
  rows.push(o); if (!r.noindex) for (const x of o.missing) (miss[x] ??= []).push(r.slug);
}
const V = rows.filter((r) => !r.hidden), n = (f) => V.filter(f).length, ex = (f, c = 12) => V.filter(f).slice(0, c).map((r) => r.slug).join(", "), tally = (f) => Object.entries(V.reduce((a, r) => ((a[f(r)] = (a[f(r)] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
console.log("published", rows.length, "searchable", V.length, "no shell", n((r) => !r.shell));
console.log("MISSING in page data (searchable):"); for (const x of F) console.log(`  ${x}: ${(miss[x] || []).length}  ${(miss[x] || []).slice(0, 15).join(", ")}`);
console.log("db category empty", n((r) => !r.category), ex((r) => !r.category)); console.log("categories", tally((r) => r.sCat).slice(0, 80).map((x) => x.join(" ")).join(" | "));
console.log("cuisines", tally((r) => JSON.stringify(r.cuisine)).slice(0, 80).map((x) => x.join(" ")).join(" | "));
console.log("author", tally((r) => r.author)); console.log("keywords<8", n((r) => r.kw < 8));
console.log("db calories null", n((r) => r.cal == null), "0", n((r) => r.cal === 0), "macros null", n((r) => r.macros.some((x) => x == null)));
console.log("blank ingredient rows", n((r) => r.blankIng > 0), V.filter((r) => r.blankIng > 0).map((r) => `${r.slug}(${r.blankIng}/${r.ing + r.blankIng})`).join(", ")); console.log("schema blank ingredients", n((r) => r.sBlank > 0));
console.log("ingredients count", tally((r) => (r.ing <= 6 ? r.ing : "7+")), "all without quantity", n((r) => r.ing && r.noQty === r.ing), "over half without", n((r) => r.ing && r.noQty > r.ing / 2));
console.log("steps count", tally((r) => (r.steps <= 6 ? r.steps : "7+"))); const b = [0, 15, 25, 40, 60, 100, 150, 1e9]; console.log("method words", b.slice(0, -1).map((lo, i) => `${lo}-${b[i + 1]}: ${n((r) => r.words >= lo && r.words < b[i + 1])}`).join(" | "));
console.log("db time columns null", n((r) => r.dbTimes[0] == null), n((r) => r.dbTimes[1] == null), n((r) => r.dbTimes[2] == null));
console.log("rights", tally((r) => r.rights));
const near = V.filter((r) => r.words < 40 || r.ing <= 2 || r.steps <= 2 || r.blankIng > 0); console.log("THIN (method<40 words, or <=2 ingredients/steps, or blank ingredients):", near.length, near.sort((a, b) => a.words - b.words).slice(0, 60).map((r) => `${r.slug}[${r.ing}i ${r.steps}s ${r.words}w]`).join(", "));
const t = Object.keys(R[0]); console.log("columns", t.join(","));
writeFileSync("tmp/schema-audit.json", JSON.stringify(rows));
for (const q of ["recipe_reviews", "reviews", "recipe_ratings", "ratings"]) { const r = await fetch(`${u}/rest/v1/${q}?select=*&limit=1000`, { headers: h }); const j = await r.json(); console.log(q, r.status, Array.isArray(j) ? `${j.length} rows, fields ${Object.keys(j[0] || {})}` : j.message); }
