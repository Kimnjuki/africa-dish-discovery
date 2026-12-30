import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { RECIPE_ALIAS_PAIRS, NON_ASCII_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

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

const recipes = await fetchAll("recipes?select=slug,name,country,status,noindex,is_african,image_url");
const readiness = await fetchAll("recipe_publish_readiness?select=slug,blockers");
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const publicKeys = new Set(
  published.map((r) => `${String(r.name).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${r.country}`)
);
const unique = recipes.filter((r) => {
  if (r.status === "published" && r.noindex !== true) return false;
  if ((readyBySlug.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (aliasLosers.has(r.slug) || asciiStorage.has(r.slug)) return false;
  const keyName = `${String(r.name).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${r.country}`;
  if (publicKeys.has(keyName)) return false;
  return true;
});
const byCountry = {};
for (const r of unique.sort((a, b) => `${a.country}${a.name}`.localeCompare(`${b.country}${b.name}`))) {
  (byCountry[r.country] ||= []).push(`${r.slug} | ${r.name}`);
}
console.log(JSON.stringify({ count: unique.length, byCountry }, null, 2));
