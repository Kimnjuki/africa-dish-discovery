import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const rows = await (await fetch(`${url}/rest/v1/recipes?select=slug,passive_time_minutes,summary&status=eq.published&passive_time_minutes=gt.0`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json();
console.log("recipes with resting time:", rows.length);
for (const r of rows) { let h; try { h = readFileSync(`public/recipe/${r.slug}/index.html`, "utf8"); } catch { continue; } const d = (h.match(/name="description" content="([^"]*)"/) || [])[1]; if (/Ready in \d|\d (min|hr) total/.test(d)) console.log(r.slug, r.passive_time_minutes, r.summary.length, "|", d); }
