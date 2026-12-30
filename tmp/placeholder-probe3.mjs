import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const all = async (p) => { const out = []; for (let f = 0; ; f += 1000) { const r = await fetch(`${url}/rest/v1/${p}`, { headers: { ...headers, Range: `${f}-${f + 999}` } }); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); const j = await r.json(); out.push(...j); if (j.length < 1000) return out; } };
const list = JSON.parse(readFileSync("tmp/placeholder-list.json", "utf8"));
const recipes = await all("recipes?select=id,slug,name,country,steps,content_rights_status,rights_notes,history_sources,updated_at&status=eq.published&order=id");
const steps = await all("recipe_steps?select=recipe_id,step_number,instruction&order=recipe_id,step_number,id");
const ings = await all("recipe_ingredients?select=recipe_id,display_text,raw_text,sort_order&order=recipe_id,sort_order,id");
const group = (a) => { const m = new Map(); for (const x of a) (m.get(x.recipe_id) || m.set(x.recipe_id, []).get(x.recipe_id)).push(x); return m; };
const sBy = group(steps), iBy = group(ings);
const text = (s) => String(typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const TEMPLATE = /clean pot, bowl, or pan ready|building flavours slowly|Add main protein and brown|seasoned aromatic base with onion|texture and seasoning are right/i;
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const res = list.map((x) => {
  const r = bySlug.get(x.slug);
  const rows = (sBy.get(r.id) || []).map((s) => s.instruction || "");
  return { t: x.t, slug: x.slug, state: !rows.length ? "no rows" : TEMPLATE.test(rows.join(" ")) ? "template too" : "REAL", rows, ing: (iBy.get(r.id) || []).map((i) => i.display_text || i.raw_text), rights: r.content_rights_status, notes: r.rights_notes, updated: r.updated_at?.slice(0, 10) };
});
const tally = {};
for (const x of res) { const k = `${x.t} ${x.state}`; tally[k] = (tally[k] || 0) + 1; }
console.log("205 list: app table state", tally);
const real = res.filter((x) => x.state === "REAL");
console.log("rights of REAL", Object.entries(Object.groupBy(real, (x) => x.rights)).map(([k, v]) => `${k}:${v.length}`));
console.log("rights_notes", Object.entries(Object.groupBy(real, (x) => String(x.notes).slice(0, 260))).map(([k, v]) => `${v.length} x ${k}`));
console.log("== REAL samples");
for (const x of real) console.log(`${x.slug} | steps ${x.rows.length} (${x.rows.join(" ").length} chars) | ing ${x.ing.length} | ${x.rows.join(" / ").slice(0, 170)}`);
let differ = 0; const d = [];
for (const r of recipes) { const rows = sBy.get(r.id); if (!rows?.length) continue; const a = norm((r.steps || []).map(text).join(" ")), b = norm(rows.map((s) => s.instruction || "").join(" ")); if (a !== b) { differ++; d.push(r.slug); } }
console.log(`== sitewide: published ${recipes.length}, with recipe_steps ${recipes.filter((r) => sBy.has(r.id)).length}, text differs from recipes.steps ${differ}; of those outside the 205: ${d.filter((s) => !list.some((x) => x.slug === s)).length}`);
console.log(d.filter((s) => !list.some((x) => x.slug === s)).slice(0, 40).join(", "));
writeFileSync("tmp/placeholder-real.json", JSON.stringify(res, null, 1));
