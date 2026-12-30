import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const api = async (p) => { const r = await fetch(`${url}/rest/v1/${p}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } }); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); };
const cb = await api("recipes?select=slug,country,status,noindex,image_url&image_url=like.*cookbook*&limit=1000");
const g = {}; for (const r of cb) { const k = `${r.country} | ${r.status}${r.noindex ? " hidden" : " PUBLIC"}`; g[k] = (g[k] || 0) + 1; } console.log("cookbook photos", cb.length, g);
const names = ["tzatziki", "kafteji", "conkies", "matapa", "kanya", "kittel", "kittl", "torbo", "torbor", "benachin", "thiebou", "ceebu"];
const rows = await api(`recipes?select=*&or=(${names.flatMap((n) => [`slug.ilike.*${n}*`, `name.ilike.*${n}*`]).join(",")})&order=slug`);
console.log("\n== matches"); for (const r of rows) console.log(r.status, r.noindex ? "hidden" : "PUBLIC", r.slug, "|", r.name, "|", r.country, "|", r.region_id, r.country_id, r.is_african, r.continent, "|", (r.image_url || "NULL").slice(-60));
const full = ["tzatziki", "kafteji-alexandrian-style", "conkies-ghana", "matapa-guinea-bissau", "kanya-chad", "kittelly-liberia", "torbojee-liberia", "benachin-fish-senegal"];
for (const s of full) { const r = rows.find((x) => x.slug === s); if (!r) { console.log("\n== NOT FOUND", s); continue; } const o = Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== null && v !== "" && !(Array.isArray(v) && !v.length) && !/^(id|created_|updated_|calories|protein|carbs|fats|avg_|rating_|diet_claims)/.test(k))); console.log("\n== " + s + "\n" + JSON.stringify(o, null, 1)); }
