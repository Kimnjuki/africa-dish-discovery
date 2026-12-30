import { readFileSync, writeFileSync } from "node:fs";
const R = JSON.parse(readFileSync("tmp/recipes-full.json", "utf8")).filter((r) => !r.noindex);
const st = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const ing = (i) => (typeof i === "string" ? i : i.display_text || i.display || i.text || [i.quantity ?? i.amount, i.unit, i.name || i.item].filter(Boolean).join(" ")).trim();
const words = (s) => (s.match(/\p{L}[\p{L}'’-]*/gu) || []).length;
const thin = R.filter((r) => words(r.steps.map(st).join(" ")) < 40);
const by = {}; for (const r of thin) (by[r.steps.map(st).join("|").toLowerCase()] ??= []).push(r);
const copied = Object.values(by).filter((g) => g.length > 1);
console.log("thin", thin.length, "copied groups", copied.length, "recipes", copied.flat().length);
for (const g of copied) { console.log("\n##", g[0].steps.map(st).join(" / ")); for (const r of g) console.log(` ${r.slug} | ${r.name} | ${r.category} | s${r.servings} p${r.prep_time_minutes} c${r.cook_time_minutes} pass${r.passive_time_minutes} | ${r.ingredients.map(ing).join("; ")} | ${(r.brief_description || r.summary || "").slice(0, 160)}`); }
writeFileSync("tmp/thin.json", JSON.stringify(thin.map((r) => ({ slug: r.slug, name: r.name, country: r.country, category: r.category, servings: r.servings, prep: r.prep_time_minutes, cook: r.cook_time_minutes, passive: r.passive_time_minutes, kcal: r.calories, tags: [...(r.tags || []), ...(r.dietary_tags || [])], ingredients: r.ingredients.map(ing), steps: r.steps.map(st), about: (r.brief_description || r.summary || "").slice(0, 300) }))));
const s = R[0]; console.log("\nSHAPES", JSON.stringify(s.ingredients[0]), JSON.stringify(s.steps[0]), s.content_rights_status, s.verification_status);
