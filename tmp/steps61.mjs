import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const get = async (q) => { const j = await (await fetch(`${url}/rest/v1/${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json(); if (!Array.isArray(j)) throw new Error(JSON.stringify(j)); return j; };
const slugs = JSON.parse(readFileSync("tmp/steps-mismatch.json", "utf8")).filter((o) => !o.noindex).map((o) => o.slug);
const text = (s) => (typeof s === "string" ? s : s?.instruction || s?.text || s?.description || "").trim();
const list = (v) => { if (typeof v === "string") { try { v = JSON.parse(v); } catch { v = v.split(/\n+/); } } return (Array.isArray(v) ? v : []).map(text).filter(Boolean); };
const unesc = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(["'\/])/g, "$1");
const norm = (s) => unesc(s).normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const out = [], g = {};
for (const slug of slugs) {
  const [r] = await get(`recipes?slug=eq.${encodeURIComponent(slug)}&select=*`);
  const rows = await get(`recipe_steps?recipe_id=eq.${r.id}&select=*&order=step_number`);
  const a = list(r.steps), b = rows.map((x) => x.instruction.trim());
  const esc = a.some((x) => /\\u[0-9a-f]{4}/i.test(x)), sameN = JSON.stringify(a.map(norm)) === JSON.stringify(b.map(norm));
  const kind = sameN ? (esc ? "escape codes only" : "punctuation/space only") : a.join("").length > b.join("").length * 1.15 ? "record fuller" : b.join("").length > a.join("").length * 1.15 ? "table fuller" : "different wording";
  g[kind] = (g[kind] || 0) + 1;
  const escFields = Object.entries(r).filter(([k, v]) => k !== "steps" && /\\+u[0-9a-f]{4}/i.test(typeof v === "string" ? v : JSON.stringify(v) || "")).map(([k]) => k);
  out.push({ slug, id: r.id, kind, type: typeof r.steps, a, b, escFields, updated: r.updated_at, rowCreated: rows[0]?.created_at, ingredients: list(r.ingredients).length ? r.ingredients : r.ingredients, prep: r.prep_time_minutes, cook: r.cook_time_minutes, passive: r.passive_time_minutes, servings: r.servings, rowExtras: rows.some((x) => x.duration_seconds || x.temperature_c || x.heat_note) });
}
console.log(g, "ingredient/other fields with escape codes:", out.filter((o) => o.escFields.length).map((o) => o.slug + ":" + o.escFields).slice(0, 10));
console.log("row extras", out.filter((o) => o.rowExtras).map((o) => o.slug));
for (const k of ["escape codes only", "punctuation/space only"]) console.log("\n" + k + ":", out.filter((o) => o.kind === k).map((o) => o.slug).join(", "));
for (const o of out.filter((o) => !/only/.test(o.kind))) console.log(`\n## ${o.slug} [${o.kind}] ${o.prep}+${o.cook} serves ${o.servings}\n RECORD: ${o.a.join(" | ")}\n TABLE:  ${o.b.join(" | ")}`);
writeFileSync("tmp/steps61.json", JSON.stringify(out, null, 1));
