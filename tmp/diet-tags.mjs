import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const rows = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/recipes?select=slug,name,ingredients,dietary_tags,allergen_tags,diet_claims_verified,country&status=eq.published&noindex=eq.false&order=id&offset=${f}&limit=1000`, { headers: { apikey: key } })).json(); rows.push(...j); if (j.length < 1000) break; }
const ing = (r) => (Array.isArray(r.ingredients) ? r.ingredients : []).map((i) => (typeof i === "string" ? i : [i.name, i.item, i.display, i.ingredient].filter(Boolean).join(" ")).toLowerCase());
const safe = /substitut|vegetarian|vegan|optional|\bor\b|meat-free|mushroom|jackfruit|coconut|peanut|groundnut|cocoa|shea|butternut|butter ?bean|almond milk|oat milk|soy|nut butter|cream of tartar|eggplant|goat pepper|fish mint|bouillon|cube|stock|broth|rice flour|corn ?flour|cassava|gluten-free|chickpea flour|gram flour|millet|teff|plantain flour|yam flour|sorghum/;
const re = { meat: /\b(beef|lamb|mutton|goat|chicken|pork|bacon|turkey|duck|veal|oxtail|tripe|liver|sausage|mince|minced meat|ground meat|stew meat|fish|tilapia|tuna|cod|snapper|mackerel|sardines?|prawns?|shrimps?|crab|crayfish|anchov\w+|squid|octopus|clams?|mussels?|snails?|caterpillars?|biltong)\b/, animal: /\b(egg|eggs|butter|ghee|milk|cheese|yogh?urt|cream|honey|buttermilk)\b/, gluten: /\b(wheat|all-purpose flour|plain flour|bread flour|semolina|couscous|bulgur|barley|pasta|spaghetti|macaroni|vermicelli|phyllo|filo|bread|baguette|breadcrumbs|spring roll wrappers?)\b/ };
const hit = (r, k) => ing(r).find((x) => re[k].test(x) && !safe.test(x));
const tag = (r, t) => (r.dietary_tags || []).some((x) => String(x).toLowerCase() === t);
const res = { vegetarian: [], vegan: [], "gluten-free": [] };
for (const r of rows) {
  const m = hit(r, "meat"), a = hit(r, "animal"), g = hit(r, "gluten");
  if (tag(r, "vegetarian") && m) res.vegetarian.push([r.slug, m]);
  if (tag(r, "vegan") && (m || a)) res.vegan.push([r.slug, m || a]);
  if (tag(r, "gluten-free") && g) res["gluten-free"].push([r.slug, g]);
}
for (const [k, v] of Object.entries(res)) console.log(`${k}: tagged ${rows.filter((r) => tag(r, k)).length}, contradicted by ingredients ${v.length}\n   ${v.slice(0, 14).map(([s, x]) => `${s} (${x.slice(0, 40)})`).join("; ")}`);
console.log("verified claims among them:", rows.filter((r) => r.diet_claims_verified && Object.values(res).some((v) => v.some(([s]) => s === r.slug))).length);
writeFileSync("tmp/diet-tags.json", JSON.stringify(res, null, 1));
const bad = new Set(res.vegetarian.map(([s]) => s));
for (const p of ["vegetarian-african-recipes"]) { const h = readFileSync(`public/${p}/index.html`, "utf8"); const l = [...new Set([...h.matchAll(/\/recipe\/([^"#?]+)"/g)].map((m) => m[1]))]; console.log(p, "links", l.length, "with meat or fish:", l.filter((s) => bad.has(s))); }
