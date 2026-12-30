import { readFileSync, writeFileSync } from "node:fs";
import { dietLabelConflict } from "../src/lib/dietTagCheck.mjs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const R = JSON.parse(readFileSync("tmp/diet-recipes.json", "utf8"));
const by = {}, kept = {};
for (const r of R) for (const f of ["dietary_tags", "tags"]) for (const t of r[f] || []) { const k = String(t).toLowerCase(); const c = dietLabelConflict(t, r); if (c) (by[k] ??= new Map()).set(r.slug, c); else if (/^(vegan|vegetarian|gluten-free|dairy-free|nut-free|halal|kosher|pescatarian|alcohol-free)$/.test(k)) (kept[k] ??= new Set()).add(r.slug); }
const short = (s) => s.replace(/\s+/g, " ").slice(0, 46);
for (const [k, m] of Object.entries(by)) console.log(`\n### ${k}: wrong ${m.size}, not contradicted ${kept[k]?.size || 0}\n${[...m].map(([s, c]) => `${s}: ${short(c)}`).join(" ; ")}`);
// near misses: kept vegetarian/vegan, but steps or summary mention meat/fish
const near = R.filter((r) => kept.vegetarian?.has(r.slug) || kept.vegan?.has(r.slug)).map((r) => { const t = JSON.stringify(r.steps) + " " + (r.summary || "") + " " + (r.brief_description || ""); const c = dietLabelConflict("vegetarian", { name: t }); const m = c && t.match(/.{0,32}\b(meat|beef|lamb|goat|chicken|fish|crayfish|shrimps?|prawns?|stock|bones?|pork|stockfish|mutton|sausage)\b.{0,24}/i); return m ? `${r.slug}: "${m[0].replace(/\s+/g, " ")}"` : null; }).filter(Boolean);
console.log(`\n### kept veg labels whose method or summary mentions meat/fish: ${near.length}\n${near.join("\n")}`);
const veganKept = R.filter((r) => kept.vegan?.has(r.slug)); const n2 = veganKept.map((r) => { const t = JSON.stringify(r.steps); const m = t.match(/.{0,30}\b(egg|eggs|butter|ghee|milk|cheese|yogurt|honey|cream)\b.{0,20}/i); return m && dietLabelConflict("vegan", { name: m[0] }) ? `${r.slug}: "${m[0]}"` : null; }).filter(Boolean); console.log(`\n### kept vegan, method mentions dairy/egg/honey: ${n2.length}\n${n2.join("\n")}`);
const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const terms = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/recipe_terms?select=recipe_id,verification,taxonomy_terms!inner(slug,type)&taxonomy_terms.type=eq.diet&order=recipe_id&offset=${f}&limit=1000`, { headers: { apikey: key } })).json(); if (!Array.isArray(j)) { console.log(j); break; } terms.push(...j); if (j.length < 1000) break; }
const id = new Map(R.map((r) => [r.id, r])), c = {}; for (const t of terms) { const k = `${t.verification}`; (c[k] ??= [0, []])[0]++; const r = id.get(t.recipe_id); if (r && dietLabelConflict(t.taxonomy_terms.slug, r)) c[k][1].push(`${r.slug}/${t.taxonomy_terms.slug}: ${short(dietLabelConflict(t.taxonomy_terms.slug, r))}`); }
console.log("\n### recipe_terms diets"); for (const [k, [n, w]] of Object.entries(c)) console.log(k, n, "wrong", w.length, w.slice(0, 40).join(" ; "));
writeFileSync("tmp/diet-review.json", JSON.stringify(Object.fromEntries(Object.entries(by).map(([k, m]) => [k, [...m]])), null, 1));
