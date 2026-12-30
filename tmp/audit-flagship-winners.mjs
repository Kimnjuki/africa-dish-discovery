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
const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = env.SUPABASE_SECRET_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 20000; from += 1000) {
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
  "recipes?select=slug,name,country,status,noindex,is_african"
);
const publicRecipes = recipes.filter((r) => r.status === "published" && r.noindex !== true);

const queries = ["suya", "bobotie", "thieboudienne", "thiebou", "injera", "ndole", "attieke", "attieke", "egusi", "doro"];
for (const q of ["suya", "bobotie", "thieb", "injera", "ndol", "atti", "doro wat", "egusi soup"]) {
  const hits = recipes.filter((r) => `${r.slug} ${r.name}`.toLowerCase().includes(q));
  console.log("\n==", q, "==");
  for (const r of hits) {
    console.log(
      `${r.status}|noindex=${r.noindex}|af=${r.is_african}|${r.country}|${r.slug}|${r.name}`
    );
  }
}

const aliases = (await import("../src/lib/recipeSlugAliases.mjs")).RECIPE_ALIAS_PAIRS;
const publicLosers = publicRecipes.filter((r) => aliases.some(([loser]) => loser === r.slug));
console.log("\npublic alias losers", publicLosers.length);
console.log(publicLosers.map((r) => r.slug).join("\n"));
