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

const ascii = new Set(NON_ASCII_ALIAS_PAIRS.map(([s]) => s));
const losers = new Set(RECIPE_ALIAS_PAIRS.map(([l]) => l));
const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,is_african,summary,image_url,content_rights_status,country_id"
);
const ready = new Map(
  (await fetchAll("recipe_publish_readiness?select=slug,blockers")).map((r) => [r.slug, r])
);
const unpublished = recipes.filter((r) => !(r.status === "published" && r.noindex !== true));
const remaining = unpublished.filter((r) => {
  if ((ready.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (!r.country || r.country === "Global" || String(r.country).includes("/")) return false;
  if (ascii.has(r.slug) || losers.has(r.slug)) return false;
  return true;
});
const compare = JSON.parse(readFileSync("output/depth-near-dupe-compare.json", "utf8"));
const flagged = new Set(compare.flagged.map((f) => f.slug));
const clean = remaining.filter((r) => !flagged.has(r.slug));
const THIN = new Set(["Gabon", "Republic of the Congo", "Tanzania", "Uganda"]);
const thinUnpub = unpublished
  .filter((r) => THIN.has(r.country))
  .map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    status: r.status,
    noindex: r.noindex,
    rights: r.content_rights_status,
    country_id: r.country_id,
    blockers: ready.get(r.slug)?.blockers || ["missing_readiness"],
    image: r.image_url,
  }));

const out = {
  remaining: remaining.map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    image: r.image_url,
    summary: r.summary,
  })),
  clean: clean.map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    summary: String(r.summary || "").slice(0, 180),
    image: r.image_url,
  })),
  flagged: [...flagged],
  thinUnpub,
};
writeFileSync("output/live-zero-clean-and-thin.json", JSON.stringify(out, null, 2));
const blockerCounts = thinUnpub.reduce((acc, row) => {
  if (!row.blockers.length) acc.zero = (acc.zero || 0) + 1;
  for (const b of row.blockers) acc[b] = (acc[b] || 0) + 1;
  return acc;
}, {});
console.log(
  JSON.stringify(
    {
      remaining: remaining.length,
      clean: clean.length,
      cleanRows: out.clean,
      thinUnpubCount: thinUnpub.length,
      thinZero: thinUnpub.filter((t) => !t.blockers.length),
      thinBlockedSummary: blockerCounts,
    },
    null,
    2
  )
);
