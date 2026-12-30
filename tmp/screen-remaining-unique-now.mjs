import { readFileSync, writeFileSync } from "node:fs";
import { NON_ASCII_ALIAS_PAIRS, RECIPE_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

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

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,summary,image_url,is_african,content_rights_status,ingredients,steps,prep_time_minutes,cook_time_minutes,servings,country_id,geo_scope"
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const ascii = new Set(NON_ASCII_ALIAS_PAIRS.map(([s]) => s));
const losers = new Set(RECIPE_ALIAS_PAIRS.map(([l]) => l));
const ready = new Map(
  (await fetchAll("recipe_publish_readiness?select=slug,blockers")).map((r) => [r.slug, r])
);

const remaining = recipes.filter((r) => {
  if (r.status === "published" && r.noindex !== true) return false;
  if ((ready.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (!r.country || r.country === "Global" || String(r.country).includes("/")) return false;
  if (ascii.has(r.slug) || losers.has(r.slug)) return false;
  return true;
});

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const rows = remaining.map((r) => {
  const sameCountry = published.filter((p) => p.country === r.country);
  const n = norm(r.name);
  const exact = sameCountry.filter((p) => norm(p.name) === n);
  const contains = sameCountry
    .filter((p) => {
      const pn = norm(p.name);
      return pn.includes(n) || n.includes(pn);
    })
    .map((p) => `${p.slug}|${p.name}`);
  return {
    slug: r.slug,
    name: r.name,
    country: r.country,
    status: r.status,
    rights: r.content_rights_status,
    summary: r.summary,
    image_url: r.image_url,
    ingredientCount: Array.isArray(r.ingredients) ? r.ingredients.length : 0,
    stepCount: Array.isArray(r.steps) ? r.steps.length : 0,
    exact: exact.map((p) => p.slug),
    contains,
    publishedSameCountry: sameCountry.map((p) => `${p.slug}|${p.name}`),
  };
});

writeFileSync("output/remaining-unique-now.json", JSON.stringify({ generatedAt: new Date().toISOString(), remaining: rows.length, rows }, null, 2));
console.log(JSON.stringify(rows.map((r) => ({
  slug: r.slug,
  country: r.country,
  name: r.name,
  exact: r.exact,
  contains: r.contains.slice(0, 4),
  imageHost: (() => { try { return new URL(r.image_url).hostname; } catch { return null; } })(),
  summary: String(r.summary || "").slice(0, 90),
})), null, 2));
