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

const pack = JSON.parse(readFileSync("data/thin-hub-depth-pack.json", "utf8"));
const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,country_id,content_rights_status,image_url,summary,ingredients,steps,prep_time_minutes,cook_time_minutes,servings,category"
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const packHits = pack.recipes.map((p) => {
  const hit = bySlug.get(p.slug);
  const sameName = recipes.filter(
    (r) =>
      r.country === p.country &&
      String(r.name).toLowerCase() === String(p.name).toLowerCase()
  );
  const near = published
    .filter((r) => r.country === p.country)
    .filter((r) => {
      const a = String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, " ");
      const b = String(r.name).toLowerCase().replace(/[^a-z0-9]+/g, " ");
      return a.includes(b) || b.includes(a) || a.split(" ").some((w) => w.length > 3 && b.includes(w));
    })
    .map((r) => `${r.slug}|${r.name}`);
  return {
    slug: p.slug,
    name: p.name,
    country: p.country,
    exists: Boolean(hit),
    existingStatus: hit?.status || null,
    sameName: sameName.map((r) => `${r.slug}|${r.status}`),
    nearPublished: near,
  };
});

const ascii = new Set(NON_ASCII_ALIAS_PAIRS.map(([s]) => s));
const losers = new Set(RECIPE_ALIAS_PAIRS.map(([l]) => l));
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

function tokens(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["with", "and", "the", "style", "recipe", "african"].includes(w));
}

const remainingDetail = remaining.map((r) => {
  const sameCountryPub = published.filter((p) => p.country === r.country);
  const nameTok = new Set(tokens(r.name));
  const slugTok = new Set(tokens(r.slug.replace(/-/g, " ")));
  const overlaps = sameCountryPub
    .map((p) => {
      const pt = new Set([...tokens(p.name), ...tokens(p.slug.replace(/-/g, " "))]);
      const inter = [...nameTok, ...slugTok].filter((t) => pt.has(t));
      const uniqueInter = [...new Set(inter)];
      return { slug: p.slug, name: p.name, shared: uniqueInter };
    })
    .filter((x) => x.shared.length)
    .sort((a, b) => b.shared.length - a.shared.length)
    .slice(0, 6);
  return {
    slug: r.slug,
    name: r.name,
    country: r.country,
    noindex: r.noindex,
    status: r.status,
    summary: String(r.summary || "").slice(0, 160),
    imageHost: (() => {
      try {
        return new URL(r.image_url).hostname;
      } catch {
        return null;
      }
    })(),
    overlaps,
  };
});

const sample = recipes.find((r) => r.slug === "nyembwe-chicken-gabon");
const out = {
  generatedAt: new Date().toISOString(),
  packCount: pack.recipes.length,
  packHits,
  packExisting: packHits.filter((p) => p.exists),
  remainingZero: remaining.length,
  remainingDetail,
  sampleKeys: sample ? Object.keys(sample) : [],
  sampleIngredient: sample?.ingredients?.[0] || null,
};
writeFileSync("output/depth-unique-probe.json", JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      packCount: out.packCount,
      packExisting: out.packExisting.length,
      remainingZero: out.remainingZero,
      remaining: remainingDetail.map((r) => ({
        slug: r.slug,
        country: r.country,
        name: r.name,
        noindex: r.noindex,
        topOverlap: r.overlaps[0] || null,
      })),
    },
    null,
    2
  )
);
