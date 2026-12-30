import { readFileSync, writeFileSync, existsSync } from "node:fs";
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
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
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
  "recipes?select=slug,name,country,status,noindex,is_african,continent"
);
const publicRecipes = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const publicAfrican = publicRecipes.filter((r) => r.is_african === true || r.continent === "Africa");

const CANON = {
  "Cape Verde": "Cabo Verde",
  "Ivory Coast": "Cote d'Ivoire",
};
const counts = {};
for (const r of publicAfrican) {
  const c = CANON[r.country] || r.country || "(none)";
  counts[c] = (counts[c] || 0) + 1;
}
const rows = Object.entries(counts)
  .map(([country, count]) => ({ country, count }))
  .sort((a, b) => a.count - b.count || a.country.localeCompare(b.country));

const flagships = ["injera", "bobotie", "suya", "thieboudienne", "koshari", "nyama-choma", "jollof-rice-nigeria", "cachupa"];
const flagshipStatus = flagships.map((slug) => {
  const r = recipes.find((x) => x.slug === slug);
  return r
    ? { slug, status: r.status, noindex: r.noindex, is_african: r.is_african, country: r.country }
    : { slug, missing: true };
});

const publicNameDupes = new Map();
for (const r of publicAfrican) {
  const key = `${String(r.name || "").toLowerCase()}|${r.country}`;
  if (!publicNameDupes.has(key)) publicNameDupes.set(key, []);
  publicNameDupes.get(key).push(r.slug);
}

const out = {
  inventory: recipes.length,
  public: publicRecipes.length,
  publicAfrican: publicAfrican.length,
  countries: rows.length,
  thinnest: rows.slice(0, 12),
  fattest: [...rows].sort((a, b) => b.count - a.count).slice(0, 8),
  flagshipStatus,
  remainingExactDupes: [...publicNameDupes.values()].filter((g) => g.length > 1),
  grape: recipes.find((r) => r.slug === "stuffed-grape-leaves-sy"),
};
writeFileSync(resolve(root, "output/ladhaquest-catalog-after-gap-fixes.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
