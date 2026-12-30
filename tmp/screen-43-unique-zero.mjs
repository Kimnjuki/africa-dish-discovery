import { readFileSync, writeFileSync } from "node:fs";
import { RECIPE_ALIAS_PAIRS, NON_ASCII_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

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

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,summary,is_african,image_url,content_rights_status"
);
const readiness = await fetchAll("recipe_publish_readiness?select=slug,blockers");
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const publicKeys = new Set(published.map((r) => `${norm(r.name)}|${r.country}`));

const unique = recipes.filter((r) => {
  if (r.status === "published" && r.noindex !== true) return false;
  if ((readyBySlug.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  if (aliasLosers.has(r.slug) || asciiStorage.has(r.slug)) return false;
  if (!r.country || r.country === "Global" || String(r.country).includes("/")) return false;
  if (publicKeys.has(`${norm(r.name)}|${r.country}`)) return false;
  return true;
});

const rows = unique
  .sort((a, b) => `${a.country}${a.name}`.localeCompare(`${b.country}${b.name}`))
  .map((r) => {
    const same = published.filter((p) => p.country === r.country);
    const n = norm(r.name);
    const tokens = n.split(" ").filter((t) => t.length > 2);
    const near = same
      .map((p) => {
        const pn = norm(p.name);
        const pt = pn.split(" ").filter((t) => t.length > 2);
        const overlap = tokens.filter((t) => pt.includes(t)).length;
        const score = tokens.length ? overlap / tokens.length : 0;
        return { slug: p.slug, name: p.name, summary: p.summary, score, pn };
      })
      .filter((p) => p.score >= 0.4 || p.pn.includes(n) || n.includes(p.pn))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    return {
      slug: r.slug,
      name: r.name,
      country: r.country,
      status: r.status,
      noindex: r.noindex,
      rights: r.content_rights_status,
      summary: r.summary,
      near,
      sameCountryPublished: same.map((p) => `${p.slug}|${p.name}`),
    };
  });

writeFileSync("output/screen-43-unique-zero.json", JSON.stringify({ count: rows.length, rows }, null, 2));
console.log(
  JSON.stringify(
    rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      country: r.country,
      near: r.near.map((n) => `${n.slug}|${n.name}|${n.score.toFixed(2)}`),
    })),
    null,
    2
  )
);
