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
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "";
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

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,summary"
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const countries = [
  "Cameroon",
  "Uganda",
  "Tanzania",
  "Madagascar",
  "Equatorial Guinea",
  "Republic of the Congo",
  "Malawi",
  "Mozambique",
  "Central African Republic",
  "Ethiopia",
  "Nigeria",
  "Zimbabwe",
  "Gabon",
];
const out = {};
for (const c of countries) {
  out[c] = published
    .filter((r) => r.country === c)
    .map((r) => ({ slug: r.slug, name: r.name, summary: r.summary }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
writeFileSync("output/published-names-draft-screen.json", JSON.stringify(out, null, 2));
for (const c of countries) {
  console.log(`\n== ${c} (${out[c].length}) ==`);
  for (const r of out[c]) console.log(`${r.slug} | ${r.name}`);
}
