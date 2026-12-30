import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}` };
const rows = JSON.parse(readFileSync("tmp/photo-rows.json", "utf8"));
const by = {}; for (const r of rows) { const m = /\/cookbooks\/([^/]+)\//.exec(r.image_url || ""); if (!m) continue; const k = `${m[1]} | ${r.status} noindex:${r.noindex} | ${r.country}`; (by[k] ||= []).push(r.slug); }
for (const [k, v] of Object.entries(by)) console.log(v.length, k, v.slice(0, 4).join(", "));
// every text column of every table exposed through the API
const spec = await (await fetch(`${url}/rest/v1/`, { headers: H })).json();
for (const [t, d] of Object.entries(spec.definitions || {})) {
  const hits = [];
  for (const [c, p] of Object.entries(d.properties || {})) {
    if (!/^(string|array)$/.test(p.type || "string") && !/json/.test(p.format || "")) continue;
    if (/uuid|timestamp|date|time/.test(p.format || "")) continue;
    if (p.enum) continue;
    let n = 0, bad = "";
    for (let o = 0; ; o += 1000) { const r = await fetch(`${url}/rest/v1/${t}?select=${c}&${c}=not.is.null&limit=1000&offset=${o}`, { headers: H }); if (!r.ok) { bad = String(r.status); break; } const j = await r.json(); n += j.filter((x) => JSON.stringify(x).includes("/cookbooks/")).length; if (j.length < 1000) break; }
    if (n || bad) hits.push(`${c}:${n || "ERR" + bad}`);
  }
  if (hits.length) console.log("table", t, hits.join(", "));
}
console.log("tables", Object.keys(spec.definitions || {}).length);
