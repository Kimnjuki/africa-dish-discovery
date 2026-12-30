import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" };
const rows = []; for (let f = 0; ; f += 1000) { const j = await (await fetch(`${url}/rest/v1/recipes?select=slug,prep_time,cook_time,prep_time_minutes,cook_time_minutes&status=eq.published&order=slug&offset=${f}&limit=1000`, { headers: H })).json(); rows.push(...j); if (j.length < 1000) break; }
const differ = rows.filter((r) => (r.prep_time_minutes != null && r.prep_time !== r.prep_time_minutes) || (r.cook_time_minutes != null && r.cook_time !== r.cook_time_minutes));
console.log("columns disagree:", differ.length, differ.map((r) => `${r.slug} ${r.prep_time}/${r.cook_time} vs ${r.prep_time_minutes}/${r.cook_time_minutes}`));
const r = differ.find((x) => x.slug === "sfinz");
const res = await fetch(`${url}/rest/v1/recipes?slug=eq.sfinz&select=slug,prep_time,cook_time`, { method: "PATCH", headers: H, body: JSON.stringify({ prep_time: r.prep_time_minutes, cook_time: r.cook_time_minutes }) });
console.log("legacy write on sfinz:", res.status, await res.text());
