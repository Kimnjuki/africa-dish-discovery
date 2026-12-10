import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}
const env = { ...loadEnv(), ...process.env };
const u = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/^["']|["']$/g, "");
const k = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").replace(/^["']|["']$/g, "");
console.log("url", u);
const h = { apikey: k, Authorization: `Bearer ${k}` };

const sample = await fetch(
  `${u}/rest/v1/recipes?select=id,slug,name,country,item_type,type,category,ingredients,steps,history,region,cuisine_type,verification_status,is_verified_authentic,dietary_tags,allergen_tags,tags,summary,brief_description,dish_id&slug=eq.thieboudienne&limit=1`,
  { headers: h }
);
const s = await sample.json();
console.log("sample status", sample.status);
console.log(JSON.stringify(s?.[0] || s, null, 2)?.slice(0, 2500));

const countries = [
  "Senegal",
  "Mauritania",
  "Mali",
  "Burkina Faso",
  "Niger",
  "Chad",
  "Sudan",
  "Cameroon",
  "Central African Republic",
  "Equatorial Guinea",
  "Gabon",
  "Republic of the Congo",
  "Democratic Republic of the Congo",
  "Sao Tome and Principe",
];
const or = countries.map((c) => `country.eq.${encodeURIComponent(c)}`).join(",");
const res = await fetch(
  `${u}/rest/v1/recipes?select=slug,name,country,item_type&or=(${or})&limit=2000`,
  { headers: h }
);
const rows = await res.json();
console.log("\nlive count", Array.isArray(rows) ? rows.length : rows);
if (Array.isArray(rows)) {
  const byC = {};
  const types = {};
  for (const r of rows) {
    byC[r.country] = (byC[r.country] || 0) + 1;
    types[r.item_type || "?"] = (types[r.item_type || "?"] || 0) + 1;
  }
  console.log("by country", byC);
  console.log("item_types", types);
  console.log(
    "drink samples",
    rows.filter((r) => String(r.item_type || "").toLowerCase().includes("drink")).slice(0, 5)
  );
}

const dishSample = await fetch(`${u}/rest/v1/dishes?select=*&limit=1`, { headers: h });
const d = await dishSample.json();
console.log("\ndish keys", d?.[0] ? Object.keys(d[0]).sort() : d);
