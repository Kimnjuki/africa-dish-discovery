import { readFileSync, writeFileSync } from "node:fs";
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

const STOP = new Set(
  "with and the ya wa style recipe soup stew sauce dish african authentic homemade traditional".split(" ")
);
function fold(s) {
  return String(s || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/matooke/g, "matoke")
    .replace(/obushera/g, "bushera")
    .replace(/muriwo unedovi/g, "muriwo une dovi")
    .replace(/saka saka/g, "cassava leaf")
    .replace(/pondu/g, "cassava leaf")
    .replace(/feuilles de manioc/g, "cassava leaf")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function tokens(s) {
  return fold(s)
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}
function overlap(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return { score: 0, shared: [] };
  const shared = [...A].filter((t) => B.has(t));
  return { score: shared.length / Math.min(A.size, B.size), shared };
}

const recipes = await fetchAll("recipes?select=slug,name,country,status,noindex,is_african");
const readiness = await fetchAll("recipe_publish_readiness?select=slug,blockers");
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([l]) => l));
const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([s]) => s));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const unique = recipes.filter((r) => {
  if (r.status === "published" && r.noindex !== true) return false;
  if ((readyBySlug.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (aliasLosers.has(r.slug) || asciiStorage.has(r.slug)) return false;
  return true;
});

const rows = unique.map((d) => {
  const same = published.filter((p) => p.country === d.country);
  const hits = same
    .map((p) => {
      const nameHit = overlap(d.name, p.name);
      const slugHit = overlap(d.slug.replace(/-/g, " "), p.slug.replace(/-/g, " "));
      const score = Math.max(nameHit.score, slugHit.score);
      return { slug: p.slug, name: p.name, score: Number(score.toFixed(2)), shared: [...new Set([...nameHit.shared, ...slugHit.shared])] };
    })
    .filter((h) => h.score >= 0.5 || h.shared.length >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  return { slug: d.slug, name: d.name, country: d.country, publishedSameCountry: same.length, hits };
});

const flagged = rows.filter((r) => r.hits.some((h) => h.score >= 0.5));
const weak = rows.filter((r) => r.hits.length && !r.hits.some((h) => h.score >= 0.5));
writeFileSync(resolve(root, "output/unique-vs-published-overlap.json"), JSON.stringify({ flagged, weak, all: rows }, null, 2));
console.log(
  JSON.stringify(
    {
      unique: unique.length,
      flagged: flagged.map((r) => ({
        slug: r.slug,
        name: r.name,
        country: r.country,
        hits: r.hits.filter((h) => h.score >= 0.5).map((h) => `${h.slug}:${h.score}:${h.shared.join(",")}`),
      })),
      weakSample: weak.slice(0, 50).map((r) => ({
        slug: r.slug,
        name: r.name,
        country: r.country,
        hits: r.hits.map((h) => `${h.slug}:${h.shared.join(",")}`),
      })),
    },
    null,
    2
  )
);
