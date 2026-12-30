import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const u = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, k = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, h = { apikey: k, Authorization: `Bearer ${k}`, "Content-Type": "application/json" };
const [r] = await (await fetch(`${u}/rest/v1/recipes?slug=eq.shiro-wat-ethiopia&select=id,summary,brief_description,history,ingredients,dietary_tags,tags`, { headers: h })).json();
console.log(JSON.stringify({ ...r, history: (r.history || "").slice(0, 300) }));
if (process.argv.includes("--apply")) { const p = {}; for (const f of ["summary", "brief_description"]) if (/vegan staple/.test(r[f] || "")) p[f] = r[f].replace("vegan staple", "meat-free staple"); console.log((await fetch(`${u}/rest/v1/recipes?id=eq.${r.id}`, { method: "PATCH", headers: h, body: JSON.stringify(p) })).status, p); }
