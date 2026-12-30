import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { RECIPE_ALIAS_PAIRS, NON_ASCII_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";
function resolveCountryLabel(raw) {
  const n = String(raw || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  const aliases = {
    gabon: { name: "Gabon", is_african: true },
    "republic of the congo": { name: "Republic of the Congo", is_african: true },
    tanzania: { name: "Tanzania", is_african: true },
    uganda: { name: "Uganda", is_african: true },
  };
  if (aliases[n]) return aliases[n];
  if (!n || n === "global" || n.includes("/") || n === "syria") return { name: raw, is_african: false };
  return { name: raw, is_african: true };
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return {};
  return Object.fromEntries(
    readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
}

const env = { ...loadEnv(), ...process.env };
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

function hostOf(imageUrl) {
  try {
    return new URL(imageUrl).hostname;
  } catch {
    return "(invalid)";
  }
}

function nameKey(name, country) {
  return `${String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()}|${String(country || "").trim()}`;
}

const THIN = [
  "Gabon",
  "Republic of the Congo",
  "Tanzania",
  "Uganda",
];

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,is_african,continent,image_url,summary,category"
);
const readiness = await fetchAll(
  "recipe_publish_readiness?select=id,slug,name,status,noindex,country,is_african,blockers,content_rights_status"
);
const readyBySlug = new Map(readiness.map((r) => [r.slug, r]));
const aliasLosers = new Set(RECIPE_ALIAS_PAIRS.map(([loser]) => loser));
const asciiStorage = new Set(NON_ASCII_ALIAS_PAIRS.map(([storage]) => storage));

const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const publicAfrican = published.filter((r) => {
  const def = resolveCountryLabel(r.country);
  return def?.is_african;
});

const counts = {};
for (const r of publicAfrican) {
  const def = resolveCountryLabel(r.country);
  counts[def.name] = (counts[def.name] || 0) + 1;
}

const publicNameKeys = new Set(published.map((r) => nameKey(r.name, r.country)));

function classifyDraft(r) {
  const ready = readyBySlug.get(r.slug);
  const blockers = ready?.blockers || [];
  return {
    slug: r.slug,
    name: r.name,
    country: r.country,
    status: r.status,
    noindex: r.noindex,
    is_african: r.is_african,
    blockers,
    aliasLoser: aliasLosers.has(r.slug),
    asciiStorage: asciiStorage.has(r.slug),
    nameAlreadyPublic: publicNameKeys.has(nameKey(r.name, r.country)),
    hasImage: Boolean(r.image_url),
  };
}

const thinReport = {};
for (const country of THIN) {
  const publishedHere = publicAfrican.filter((r) => resolveCountryLabel(r.country)?.name === country || r.country === country);
  const drafts = recipes
    .filter((r) => r.status !== "published" || r.noindex === true)
    .filter((r) => r.country === country || resolveCountryLabel(r.country)?.name === country)
    .map(classifyDraft);
  thinReport[country] = {
    published: publishedHere.length,
    publishedSlugs: publishedHere.map((r) => r.slug).sort(),
    drafts: drafts.length,
    zeroBlockerUnique: drafts.filter(
      (d) => d.blockers.length === 0 && !d.aliasLoser && !d.asciiStorage && !d.nameAlreadyPublic && d.is_african !== false
    ),
    zeroBlockerDupes: drafts.filter((d) => d.blockers.length === 0 && d.nameAlreadyPublic),
    blocked: drafts.filter((d) => d.blockers.length > 0),
  };
}

const zeroBlockerDrafts = recipes
  .filter((r) => r.status !== "published" || r.noindex === true)
  .map(classifyDraft)
  .filter((d) => d.blockers.length === 0 && d.is_african !== false);

const uniqueZero = zeroBlockerDrafts.filter(
  (d) => !d.aliasLoser && !d.asciiStorage && !d.nameAlreadyPublic
);

const hosts = {};
for (const r of published) {
  const host = r.image_url ? hostOf(r.image_url) : "(none)";
  hosts[host] = (hosts[host] || 0) + 1;
}

const imageGroups = new Map();
for (const r of published) {
  if (!r.image_url) continue;
  if (!imageGroups.has(r.image_url)) imageGroups.set(r.image_url, []);
  imageGroups.get(r.image_url).push({ slug: r.slug, name: r.name, country: r.country });
}
const duplicateImages = [...imageGroups.entries()]
  .filter(([, rows]) => rows.length > 1)
  .sort((a, b) => b[1].length - a[1].length)
  .slice(0, 40)
  .map(([image_url, rows]) => ({ image_url, count: rows.length, recipes: rows }));

const unsplash = published.filter((r) => /unsplash\.com/i.test(r.image_url || ""));
const missingImage = published.filter((r) => !r.image_url);

const report = {
  generatedAt: new Date().toISOString(),
  inventory: recipes.length,
  published: published.length,
  publishedAfrican: publicAfrican.length,
  counts,
  thinReport: Object.fromEntries(
    Object.entries(thinReport).map(([country, row]) => [
      country,
      {
        published: row.published,
        publishedSlugs: row.publishedSlugs,
        drafts: row.drafts,
        zeroBlockerUnique: row.zeroBlockerUnique,
        zeroBlockerDupes: row.zeroBlockerDupes.length,
        blockedCount: row.blocked.length,
        blockerTally: row.blocked.reduce((acc, d) => {
          for (const b of d.blockers) acc[b] = (acc[b] || 0) + 1;
          return acc;
        }, {}),
        blockedSample: row.blocked.slice(0, 12),
      },
    ])
  ),
  zeroBlockerAfricanDrafts: zeroBlockerDrafts.length,
  uniqueZeroBlockerDrafts: uniqueZero.length,
  uniqueZeroByCountry: uniqueZero.reduce((acc, d) => {
    acc[d.country || "(none)"] = (acc[d.country || "(none)"] || 0) + 1;
    return acc;
  }, {}),
  uniqueZeroSample: uniqueZero.slice(0, 40),
  imageHosts: Object.entries(hosts)
    .sort((a, b) => b[1] - a[1])
    .map(([host, count]) => ({ host, count })),
  unsplashPublished: unsplash.length,
  unsplashSample: unsplash.slice(0, 25).map((r) => ({ slug: r.slug, name: r.name, country: r.country, image_url: r.image_url })),
  missingImagePublished: missingImage.length,
  duplicateImageGroups: duplicateImages.length,
  duplicateImages,
};

const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "catalog-depth-drafts-images-audit.json"), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      published: report.published,
      thin: Object.fromEntries(
        Object.entries(thinReport).map(([c, r]) => [
          c,
          {
            published: r.published,
            drafts: r.drafts,
            uniqueReady: r.zeroBlockerUnique.length,
            blocked: r.blocked.length,
            uniqueReadySlugs: r.zeroBlockerUnique.map((d) => d.slug),
          },
        ])
      ),
      uniqueZeroBlockerDrafts: uniqueZero.length,
      uniqueZeroByCountry: report.uniqueZeroByCountry,
      imageHosts: report.imageHosts.slice(0, 12),
      unsplashPublished: unsplash.length,
      duplicateImageGroups: duplicateImages.length,
    },
    null,
    2
  )
);
