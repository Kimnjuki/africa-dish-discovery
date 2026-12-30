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

function norm(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function tokens(value) {
  return new Set(norm(value).split(/\s+/).filter((w) => w.length > 2 && !["with", "and", "the", "style", "recipe", "african", "traditional"].includes(w)));
}
function jaccard(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let hit = 0;
  for (const t of A) if (B.has(t)) hit += 1;
  return hit / new Set([...A, ...B]).size;
}

const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const aliasWinners = new Set(RECIPE_ALIAS_PAIRS.map(([, winner]) => winner));

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,summary,image_url,content_rights_status,rights_notes,tags,history,category"
);
const readiness = await fetchAll("recipe_publish_readiness?select=slug,blockers");
const ready = new Map(readiness.map((r) => [r.slug, r]));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const unpublished = recipes.filter((r) => !(r.status === "published" && r.noindex !== true));

const publicNames = new Set(published.map((r) => `${norm(r.name)}|${String(r.country || "").trim()}`));

const remaining = unpublished.filter((r) => {
  if ((ready.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (!r.country || r.country === "Global" || String(r.country).includes("/")) return false;
  if (asciiStorage.has(r.slug) || aliasLosers.has(r.slug)) return false;
  return true;
});

const rows = remaining.map((d) => {
  const same = published.filter((p) => p.country === d.country);
  const near = same
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      score: Math.max(jaccard(d.name, p.name), jaccard(d.slug, p.slug), jaccard(`${d.name} ${d.slug}`, `${p.name} ${p.slug}`)),
      included:
        norm(p.name).includes(norm(d.name)) ||
        norm(d.name).includes(norm(p.name)) ||
        norm(p.slug).includes(norm(d.slug).replace(/-/g, " ")) ||
        false,
    }))
    .filter((p) => p.score >= 0.25 || p.included)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return {
    slug: d.slug,
    name: d.name,
    country: d.country,
    status: d.status,
    noindex: d.noindex,
    aliasWinner: aliasWinners.has(d.slug),
    nameAlreadyPublic: publicNames.has(`${norm(d.name)}|${String(d.country || "").trim()}`),
    summary: String(d.summary || "").slice(0, 200),
    image_url: d.image_url,
    near,
    publishedSameCountry: same.map((p) => `${p.slug}|${p.name}`),
  };
});

const THIN = new Set(["Gabon", "Republic of the Congo", "Tanzania", "Uganda"]);
const thinBlocked = unpublished
  .filter((r) => THIN.has(r.country))
  .map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    rights: r.content_rights_status,
    rights_notes: r.rights_notes,
    tags: r.tags,
    category: r.category,
    blockers: ready.get(r.slug)?.blockers || [],
    summary: String(r.summary || "").slice(0, 220),
    history: String(r.history || "").slice(0, 220),
  }));

const flagshipNeedles = [
  ["Tanzania", "ugali"],
  ["Tanzania", "ndizi"],
  ["Tanzania", "mandazi"],
  ["Tanzania", "mahamri"],
  ["Tanzania", "mtori"],
  ["Tanzania", "makande"],
  ["Tanzania", "dagaa"],
  ["Tanzania", "kitimoto"],
  ["Gabon", "odika"],
  ["Gabon", "nyembwe"],
  ["Gabon", "poulet"],
  ["Gabon", "capitaine"],
  ["Gabon", "bouillon"],
  ["Republic of the Congo", "pondu"],
  ["Republic of the Congo", "fufu"],
  ["Republic of the Congo", "kwanga"],
  ["Republic of the Congo", "mouambe"],
  ["Republic of the Congo", "makayabu"],
  ["Uganda", "nswa"],
  ["Uganda", "white ant"],
  ["Uganda", "mukene"],
  ["Uganda", "kabalagala"],
  ["Uganda", "ggobe"],
  ["Uganda", "simsim"],
  ["Uganda", "grasshopper"],
];
const flagships = flagshipNeedles.map(([country, needle]) => {
  const hits = recipes
    .filter((r) => r.country === country && (norm(r.name).includes(needle) || norm(r.slug).includes(needle.replace(/\s+/g, "-"))))
    .map((r) => `${r.status}${r.noindex ? "/noindex" : ""}:${r.slug}|${r.name}`);
  return { country, needle, hits };
});

const out = {
  generatedAt: new Date().toISOString(),
  remainingZero: rows.length,
  remainingZeroRows: rows,
  thinBlocked,
  flagships,
};
writeFileSync("output/remaining-unique-zero-screen.json", JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      remainingZero: rows.length,
      remaining: rows.map((r) => ({
        slug: r.slug,
        name: r.name,
        country: r.country,
        nameAlreadyPublic: r.nameAlreadyPublic,
        aliasWinner: r.aliasWinner,
        near: r.near.map((n) => `${n.slug}:${n.score.toFixed(2)}${n.included ? ":inc" : ""}`),
        summary: r.summary,
      })),
      flagships: flagships.filter((f) => f.hits.length),
      missingFlagships: flagships.filter((f) => !f.hits.length),
    },
    null,
    2
  )
);
