import { readFileSync, writeFileSync } from "node:fs";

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

const compare = JSON.parse(readFileSync("output/depth-near-dupe-compare.json", "utf8"));
const flagged = new Set(compare.flagged.map((f) => f.slug));

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,is_african,summary,image_url"
);
const readiness = await fetchAll("recipe_publish_readiness?select=slug,blockers");
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const uniqueZero = recipes.filter((r) => {
  if (r.status === "published" && r.noindex !== true) return false;
  if ((readyBySlug.get(r.slug)?.blockers || []).length) return false;
  if (r.is_african === false) return false;
  return true;
});

const clean = uniqueZero.filter((r) => !flagged.has(r.slug));
const rows = clean.map((d) => {
  const same = published
    .filter((p) => p.country === d.country)
    .map((p) => `${p.slug} | ${p.name}`);
  return {
    slug: d.slug,
    name: d.name,
    country: d.country,
    summary: String(d.summary || "").slice(0, 180),
    image_url: d.image_url,
    publishedSameCountry: same,
  };
});

writeFileSync("output/clean-zero-drafts-review.json", JSON.stringify({ count: rows.length, rows }, null, 2));
console.log(JSON.stringify(rows.map((r) => ({ slug: r.slug, name: r.name, country: r.country, publishedSameCountry: r.publishedSameCountry })), null, 2));
