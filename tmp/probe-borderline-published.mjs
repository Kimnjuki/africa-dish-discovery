import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}` },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const countries = [
  "Uganda",
  "Tanzania",
  "Republic of the Congo",
  "Equatorial Guinea",
  "Mozambique",
  "Cameroon",
  "Zimbabwe",
  "Central African Republic",
  "Malawi",
  "Ethiopia",
  "Nigeria",
  "Gabon",
];
const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,summary"
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const out = {};
for (const c of countries) {
  out[c] = published.filter((r) => r.country === c).map((r) => `${r.slug}|${r.name}|${r.summary || ""}`);
}
writeFileSync("output/borderline-published-peers.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])), null, 2));
