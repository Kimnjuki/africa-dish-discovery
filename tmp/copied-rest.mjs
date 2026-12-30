import { readFileSync } from "node:fs";
const R = JSON.parse(readFileSync("tmp/recipes-full.json", "utf8")).filter((r) => !r.noindex);
const st = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const ing = (i) => (typeof i === "string" ? i : i.display_text || i.display || i.text || i.name || i.item || "").trim();
const words = (s) => (s.match(/\p{L}[\p{L}'’-]*/gu) || []).length;
const by = {}; for (const r of R) (by[r.steps.map(st).join("|").toLowerCase()] ??= []).push(r);
const g2 = Object.values(by).filter((g) => g.length > 1 && words(g[0].steps.map(st).join(" ")) >= 40);
console.log("other copied", g2.length, g2.flat().length);
for (const g of g2) { console.log("\n##", g[0].steps.map(st).join(" / ")); for (const r of g) console.log(` ${r.slug} | ${r.name} | ${r.category} | s${r.servings} p${r.prep_time_minutes} c${r.cook_time_minutes} | ${r.ingredients.map(ing).join("; ")} | ${(r.brief_description || r.summary || "").slice(0, 160)}`); }
const T = JSON.parse(readFileSync("tmp/thin.json", "utf8"));
console.log("\nthin json KB", Math.round(readFileSync("tmp/thin.json").length / 1024), "no amounts", T.filter((r) => !r.ingredients.some((i) => /\d/.test(i))).length);
const c = {}; for (const r of T) c[r.country] = (c[r.country] || 0) + 1; console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).map((x) => x.join(" ")).join(", "));
for (const r of T.filter((_, i) => i % 90 === 5)) console.log(JSON.stringify(r));
