import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const get = async (p) => (await fetch(`${url}/rest/v1/${p}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json();
const log = JSON.parse(JSON.stringify((({ plans }) => ({ changes: plans.map((p) => ({ slug: p.slug, before: p.before.recipe, after: p.after })), structured: plans }))(JSON.parse(readFileSync("output/maghreb-recipe-rewrites-2026-12-29.json", "utf8")))));
const now = new Map();
for (let f = 0; ; f += 1000) { const j = await get(`recipes?select=*&order=slug&offset=${f}&limit=1000`); for (const r of j) now.set(r.slug, r); if (j.length < 1000) break; }
const canon = (v) => (v && typeof v === "object" ? (Array.isArray(v) ? v.map(canon) : Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]))) : v);
let bad = 0;
for (const c of log.changes) for (const [k, v] of Object.entries(c.after)) { if (k === "updated_at") continue; const a = JSON.stringify(canon(v)), b = JSON.stringify(canon(now.get(c.slug)[k])); if (a !== b) { bad++; if (bad < 8) console.log("MISMATCH", c.slug, k, b?.slice(0, 120), "wanted", a.slice(0, 120)); } }
console.log("fields not matching:", bad);
const b = log.changes.map((c) => c.before);
console.log("log originals intact:", b.filter((x) => x.noindex === true).length === 0 && b.filter((x) => x.status === "draft").length === 0, "| before steps still placeholder:", log.changes.filter((c) => c.before.steps).every((c) => /building flavours slowly|clean pot, bowl/.test(JSON.stringify(c.before.steps))));
for (const s of log.structured) { const st = await get(`recipe_steps?select=step_number,instruction&recipe_id=eq.${s.recipeId}&order=step_number`), ig = await get(`recipe_ingredients?select=display_text&recipe_id=eq.${s.recipeId}`); const r = now.get(s.slug); console.log(s.slug, r.country, `steps ${st.length}/${r.steps.length}`, `linked ingredients ${ig.length}/${r.ingredients.length}`, `${r.prep_time_minutes}+${r.cook_time_minutes}+${r.passive_time_minutes} total ${r.total_time_minutes} (legacy ${r.prep_time}/${r.cook_time})`, "old rows logged", s.before.recipe_steps.length, /slowly|heavy duty|Whisk black/.test(JSON.stringify(s.before.recipe_steps))); }
const pub = [...now.values()].filter((r) => r.status === "published"); console.log("published", pub.length, "indexable", pub.filter((r) => !r.noindex).length, "hidden", pub.filter((r) => r.noindex).length, "chef verified", pub.filter((r) => r.is_verified_authentic).length);
