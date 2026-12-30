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
  "recipes?select=slug,name,country,status,noindex,summary,image_url,is_african,content_rights_status"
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

const publishedByCountry = {};
for (const r of published) {
  (publishedByCountry[r.country] ||= []).push({ slug: r.slug, name: r.name, summary: r.summary });
}

const rows = remaining.map((r) => {
  const peers = publishedByCountry[r.country] || [];
  const nName = norm(r.name);
  const nSlug = norm(r.slug.replace(/-/g, " "));
  const exactName = peers.filter((p) => norm(p.name) === nName);
  const contains = peers.filter((p) => {
    const pn = norm(p.name);
    return pn.includes(nName) || nName.includes(pn) || norm(p.slug).includes(nSlug.split(" ")[0]);
  });
  return {
    slug: r.slug,
    name: r.name,
    country: r.country,
    noindex: r.noindex,
    status: r.status,
    summary: r.summary,
    image_url: r.image_url,
    exactName,
    contains: contains.slice(0, 8),
    publishedSameCountry: peers.map((p) => `${p.slug}|${p.name}`),
  };
});

const thin = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const out = {
  remaining: rows.length,
  rows,
  thinPublished: Object.fromEntries(thin.map((c) => [c, publishedByCountry[c] || []])),
};
writeFileSync("output/unique-zero-live-screen.json", JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      remaining: rows.length,
      suspects: rows.map((r) => ({
        slug: r.slug,
        country: r.country,
        name: r.name,
        exact: r.exactName.map((x) => x.slug),
        contains: r.contains.map((x) => x.slug),
      })),
    },
    null,
    2
  )
);
