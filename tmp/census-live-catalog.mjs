import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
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

const recipes = await fetchAll("recipes?select=slug,name,country,status,noindex,image_url,is_african");
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const counts = {};
for (const r of published) counts[r.country] = (counts[r.country] || 0) + 1;
const countries = Object.keys(counts).sort();
const thin = {
  Gabon: published.filter((r) => r.country === "Gabon").map((r) => r.slug).sort(),
  "Republic of the Congo": published.filter((r) => r.country === "Republic of the Congo").map((r) => r.slug).sort(),
  Tanzania: published.filter((r) => r.country === "Tanzania").map((r) => r.slug).sort(),
  Uganda: published.filter((r) => r.country === "Uganda").map((r) => r.slug).sort(),
};
const out = {
  generatedAt: new Date().toISOString(),
  inventory: recipes.length,
  published: published.length,
  countries: countries.length,
  countryCounts: Object.fromEntries(Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]))),
  thin,
};
writeFileSync(resolve(root, "output/live-catalog-census.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ inventory: out.inventory, published: out.published, countries: out.countries, gabon: thin.Gabon.length, congo: thin["Republic of the Congo"].length, tanzania: thin.Tanzania.length, uganda: thin.Uganda.length, min: Math.min(...Object.values(counts)) }, null, 2));
