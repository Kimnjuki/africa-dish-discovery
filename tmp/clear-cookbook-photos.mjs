import { readFileSync, writeFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) { const i = line.indexOf("="); if (i > 0 && !line.startsWith("#")) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^"|"$/g, ""); }
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const q = `${url}/rest/v1/recipes?image_url=like.*cookbook*&status=eq.published&noindex=eq.true&slug=like.*egypt*`;
const all = await (await fetch(`${url}/rest/v1/recipes?image_url=like.*cookbook*&status=eq.published&select=id,slug,noindex,image_url,country_id,countries(name)`, { headers: H })).json();
if (!Array.isArray(all)) throw new Error(JSON.stringify(all));
const rows = all.filter((r) => r.noindex === true && r.countries?.name === "Egypt");
console.log("published with cookbook photo:", all.length, "| hidden Egypt:", rows.length);
if (rows.length !== 52) { console.log("expected 52, stopping"); process.exit(1); }
if (!process.argv.includes("--apply")) process.exit(0);
writeFileSync("output/egypt-cookbook-photos-before-2026-12-29.json", JSON.stringify(rows, null, 1));
let ok = 0;
for (const r of rows) {
  const res = await fetch(`${url}/rest/v1/recipes?id=eq.${r.id}`, { method: "PATCH", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify({ image_url: null }) });
  const j = await res.json();
  if (res.ok && j.length === 1 && j[0].image_url === null) ok++; else console.log("FAILED", r.slug, res.status, JSON.stringify(j).slice(0, 200));
}
const left = await (await fetch(`${url}/rest/v1/recipes?image_url=like.*cookbook*&status=eq.published&select=slug`, { headers: H })).json();
console.log("cleared", ok, "| published rows still with a cookbook photo:", left.length);
