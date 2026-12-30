import { readFileSync, readdirSync, existsSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const all = async (t, order = "id") => { const o = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/${t}?select=*&order=${order}&offset=${f}&limit=1000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json(); if (!Array.isArray(j)) { console.log(t, j.message); return o; } o.push(...j); if (j.length < 1000) return o; } };
const tests = { escape: /\\u[0-9a-f]{4}/i, mojibake: /Ã[\u0080-\u00bf©¨ª]|â€|Â[°º½¼]|\uFFFD/, entity: /&(amp|quot|#39|#x27|nbsp|eacute|lt|gt);/ };
const strings = (v, p, cb) => { if (typeof v === "string") { let j = null; if (/^\s*[[{]/.test(v)) try { j = JSON.parse(v); } catch { /* text */ } j ? strings(j, p + "(json text)", cb) : cb(v, p); } else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) strings(x, Array.isArray(v) ? p : `${p}.${k}`, cb); };
for (const t of ["recipes", "recipe_steps", "recipe_ingredients", "dishes", "blog_posts", "collections"]) {
  const rows = await all(t), hit = {};
  for (const r of rows) strings(r, "", (s, p) => { for (const [n, re] of Object.entries(tests)) if (re.test(s)) { const k = `${n} ${p} ${t === "recipes" ? `${r.status}/noindex=${r.noindex}` : ""}`; (hit[k] ??= { rows: new Set(), ex: s.slice(Math.max(0, s.search(re) - 15), s.search(re) + 35) }).rows.add(r.slug || r.id); } });
  console.log(t, rows.length, Object.entries(hit).map(([k, v]) => `\n   ${k}: ${v.rows.size} rows, e.g. "${v.ex}" (${[...v.rows][0]})`).join(""));
}
let shells = 0, inMethod = 0; const other = [];
for (const s of readdirSync("public/recipe")) { const f = `public/recipe/${s}/index.html`; if (!existsSync(f)) continue; const h = readFileSync(f, "utf8"); const body = h.slice(h.indexOf('id="root"'), h.indexOf('id="lq-recipe-data"')); if (/\\u[0-9a-f]{4}/i.test(body)) { shells++; if (/<ol>[\s\S]*\\u[0-9a-f]{4}[\s\S]*<\/ol>/i.test(body)) inMethod++; else other.push(s); } }
console.log("shells showing codes", shells, "in method", inMethod, other.slice(0, 5));
const live = await (await fetch("https://www.ladhaquest.com/recipe/derere-zimbabwe")).text(); console.log("live:", live.match(/<ol>[\s\S]{0,140}/)?.[0]);
const raw = (await (await fetch(`${url}/rest/v1/recipes?slug=in.(derere-zimbabwe,sambusa,mhadjeb,sayadeya-rice)&select=slug,steps,updated_at`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json()); for (const r of raw) console.log(r.slug, r.updated_at, typeof r.steps, JSON.stringify(r.steps).slice(0, 170));
