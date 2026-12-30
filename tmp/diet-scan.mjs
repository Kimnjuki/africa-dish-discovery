import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const all = async (q) => { const o = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/${q}&offset=${f}&limit=1000`, { headers: { apikey: key } })).json(); if (!Array.isArray(j)) throw new Error(JSON.stringify(j)); o.push(...j); if (j.length < 1000) return o; } };
const R = await all("recipes?select=id,slug,name,summary,brief_description,country,category,ingredients,steps,tags,dietary_tags,allergen_tags,noindex,diet_claims_verified&status=eq.published&order=id");
writeFileSync("tmp/diet-recipes.json", JSON.stringify(R));
const count = (f) => { const c = {}; for (const r of R) for (const t of r[f] || []) { const k = String(t).toLowerCase(); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]); };
console.log("dietary", count("dietary_tags").slice(0, 40).join(" | ")); console.log("allergen", count("allergen_tags").slice(0, 30).join(" | "));
console.log("diet words in general tags", count("tags").filter(([k]) => /veg|gluten|dairy|nut-free|halal|kosher|plant/.test(k)).join(" | "), "| verified", R.filter((r) => r.diet_claims_verified).length);
const combos = {}; for (const r of R) { const k = (r.dietary_tags || []).map(String).sort().join(","); combos[k] = (combos[k] || 0) + 1; } console.log(Object.entries(combos).sort((a, b) => b[1] - a[1]).slice(0, 14));
const claim = R.filter((r) => (r.dietary_tags || []).some((t) => /vegan|vegetarian/i.test(t)));
const names = {}; for (const r of claim) for (const i of Array.isArray(r.ingredients) ? r.ingredients : []) { const n = (typeof i === "string" ? i : i.name || i.item || i.ingredient || i.display || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[\d¼½¾⅓⅔.,/–-]+/g, " ").replace(/\b(cups?|tbsp|tsp|teaspoons?|tablespoons?|kg|g|ml|l|lb|oz|large|small|medium|chopped|sliced|fresh|ground|dried|finely|to taste|of|for|and|or|a|the|piece|pieces|cloves?|bunch|pinch)\b/g, " ").replace(/\s+/g, " ").trim(); if (n) names[n] = (names[n] || 0) + 1; }
console.log("veg-tagged", claim.length, "no ingredients", claim.filter((r) => !(r.ingredients || []).length).length, "distinct ingredient names", Object.keys(names).length);
console.log(Object.entries(names).sort((a, b) => b[1] - a[1]).map(([k, v]) => (v > 1 ? `${k}×${v}` : k)).join("; "));
