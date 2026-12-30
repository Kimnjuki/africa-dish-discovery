// Read-only: find published recipes whose steps are template text rather than a method.
import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const rows = [];
for (let from = 0; ; from += 1000) {
  const r = await fetch(`${url}/rest/v1/recipes?select=*&status=eq.published&order=slug`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + 999}` },
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  const page = await r.json();
  rows.push(...page);
  if (page.length < 1000) break;
}
const text = (s) => (typeof s === "string" ? s : String(s?.instruction || s?.text || s?.description || ""));
const ingr = (i) => (typeof i === "string" ? i : String(i?.display || i?.text || i?.name || i?.item || ""));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Mask dish and country names so repeated template sentences collapse together.
const freq = new Map();
for (const row of rows) {
  row._steps = (Array.isArray(row.steps) ? row.steps : []).map(text).filter(Boolean);
  row._masked = row._steps.map((s) => {
    let m = s;
    for (const [v, tag] of [[row.name, "{dish}"], [row.country, "{country}"]]) if (v) m = m.replace(new RegExp(esc(v), "gi"), tag);
    return m.trim();
  });
  for (const m of new Set(row._masked)) (freq.get(m) || freq.set(m, []).get(m)).push(row.slug);
}
console.log(`published ${rows.length}; columns: ${Object.keys(rows[0]).filter((k) => !k.startsWith("_")).join(", ")}`);
console.log("== sentences shared by 5+ recipes");
const shared = [...freq].filter(([, s]) => s.length >= 5).sort((a, b) => b[1].length - a[1].length);
for (const [m, s] of shared.slice(0, 45)) console.log(s.length, "|", m);

const KNOWN = /ingredients and set a clean pot, bowl, or pan ready/i;
const known = rows.filter((r) => r._steps.some((s) => KNOWN.test(s)));
const heavy = rows.filter((r) => !known.includes(r) && r._masked.length && r._masked.filter((m) => m.length > 25 && freq.get(m).length >= 5).length / r._masked.length >= 0.5);
console.log(`== known template: ${known.length}; other recipes at least half shared sentences: ${heavy.length}`);
for (const r of heavy.slice(0, 40)) console.log(r.slug, "|", r._steps.join(" / ").slice(0, 220));
console.log("== the known set");
for (const r of known) console.log(`${r.slug} | ${r.name} | ${r.country} | noindex=${r.noindex} | ${(Array.isArray(r.ingredients) ? r.ingredients : []).map(ingr).join("; ").slice(0, 130)}`);
writeFileSync("tmp/placeholder-scan.json", JSON.stringify({ known, heavy, all: rows.map((r) => ({ slug: r.slug, name: r.name, country: r.country, steps: r._steps.length })) }, null, 1));
