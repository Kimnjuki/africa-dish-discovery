import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const all = async (q) => { const o = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/${q}&offset=${f}&limit=1000`, { headers: { apikey: key } })).json(); if (!Array.isArray(j)) throw new Error(JSON.stringify(j)); o.push(...j); if (j.length < 1000) return o; } };
const recipes = await all("recipes?select=id,slug,noindex,steps&status=eq.published&order=id");
const rows = await all("recipe_steps?select=recipe_id,step_number,instruction&order=recipe_id,step_number");
const by = new Map(); for (const r of rows) (by.get(r.recipe_id) || by.set(r.recipe_id, []).get(r.recipe_id)).push(r.instruction.trim());
const text = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const list = (v) => { if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = v.split(/\n+/); } } return (Array.isArray(v) ? v : []).map(text).filter(Boolean); };
const PH = /building flavours slowly|clean pot, bowl/i;
const c = { published: recipes.length, noRows: 0, same: 0, differ: 0 }, out = [];
for (const r of recipes) {
  const a = list(r.steps), b = by.get(r.id) || [];
  if (!b.length) { c.noRows++; continue; }
  if (JSON.stringify(a) === JSON.stringify(b)) { c.same++; continue; }
  c.differ++; out.push({ slug: r.slug, noindex: r.noindex, recordPlaceholder: a.some((x) => PH.test(x)), tablePlaceholder: b.some((x) => PH.test(x)), a: a.length, b: b.length, chars: b.join(" ").length, first: b.slice(0, 3).join(" | ").slice(0, 260), rec: a[0]?.slice(0, 90) });
}
console.log(c);
const g = {}; for (const o of out) { const k = `noindex=${o.noindex} recordPlaceholder=${o.recordPlaceholder} tablePlaceholder=${o.tablePlaceholder}`; g[k] = (g[k] || 0) + 1; } console.log(g);
for (const o of out.slice(0, 40)) console.log(`${o.slug} noindex ${o.noindex} rec ${o.a}${o.recordPlaceholder ? " PLACEHOLDER" : ""} (${o.rec}) | table ${o.b}, ${o.chars} chars: ${o.first}`);
writeFileSync("tmp/steps-mismatch.json", JSON.stringify(out, null, 1));
