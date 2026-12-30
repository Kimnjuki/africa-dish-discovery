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
  "recipes?select=id,slug,name,country,status,noindex,is_african,summary,image_url,content_rights_status"
);
const readiness = await fetchAll("recipe_publish_readiness?select=slug,status,blockers,country,is_african,noindex");
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const isPublic = (r) => r.status === "published" && r.noindex !== true;
const published = recipes.filter(isPublic);
const publishedByCountry = new Map();
for (const r of published) {
  if (!publishedByCountry.has(r.country)) publishedByCountry.set(r.country, []);
  publishedByCountry.get(r.country).push(r);
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const unpublishedZero = recipes
  .filter((r) => r.is_african !== false)
  .filter((r) => !isPublic(r))
  .filter((r) => {
    const ready = readyBySlug.get(r.slug);
    return ready && (ready.blockers || []).length === 0;
  });

const rows = unpublishedZero.map((r) => {
  const peers = publishedByCountry.get(r.country) || [];
  const n = norm(r.name);
  const tokens = n.split(" ").filter((t) => t.length > 2);
  const exact = peers.filter((p) => norm(p.name) === n).map((p) => `${p.slug}|${p.name}`);
  const contains = peers
    .filter((p) => {
      const pn = norm(p.name);
      return pn.includes(n) || n.includes(pn) || tokens.every((t) => pn.includes(t));
    })
    .map((p) => `${p.slug}|${p.name}`);
  let skip = null;
  if (aliasLosers.has(r.slug)) skip = "alias_loser";
  else if (asciiStorage.has(r.slug)) skip = "non_ascii_storage_slug";
  else if (!r.country || r.country === "Global" || String(r.country).includes("/")) skip = "non_country_label";
  else if (exact.length) skip = "exact_name_already_public";
  else if (contains.length) skip = "near_duplicate_published_peer";
  return {
    slug: r.slug,
    name: r.name,
    country: r.country,
    status: r.status,
    noindex: r.noindex,
    summary: r.summary,
    skip,
    exact,
    contains: contains.filter((c) => !exact.includes(c)),
  };
});

const unique = rows.filter((r) => !r.skip);
const out = {
  generatedAt: new Date().toISOString(),
  unpublishedZero: rows.length,
  skipped: rows.filter((r) => r.skip).length,
  uniqueRemaining: unique.length,
  unique,
  skippedRows: rows.filter((r) => r.skip),
};
writeFileSync("output/unique-zero-live-rescreen.json", JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      unpublishedZero: out.unpublishedZero,
      skipped: out.skipped,
      uniqueRemaining: out.uniqueRemaining,
      unique: unique.map((r) => `${r.country}|${r.slug}|${r.name}`),
      skipReasons: rows.reduce((a, r) => {
        const k = r.skip || "unique";
        a[k] = (a[k] || 0) + 1;
        return a;
      }, {}),
    },
    null,
    2
  )
);
