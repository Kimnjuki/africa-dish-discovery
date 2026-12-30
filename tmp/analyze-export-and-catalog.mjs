import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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
const key =
  env.SUPABASE_SERVICE_ROLE_KEY ||
  env.SUPABASE_SECRET_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "";

if (!url || !key) {
  console.error("missing creds");
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 30000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}`, Prefer: "count=exact" },
    });
    if (!res.ok) {
      throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    }
    const data = await res.json();
    rows.push(...data);
    if (from === 0) {
      console.error("content-range", path.split("?")[0], res.headers.get("content-range"));
    }
    if (data.length < 1000) break;
  }
  return rows;
}

const AFRICAN_COUNTRIES = [
  "Algeria","Egypt","Libya","Morocco","Sudan","Tunisia",
  "Benin","Burkina Faso","Cabo Verde","Cape Verde","Cote d'Ivoire","Côte d'Ivoire","Ivory Coast","Gambia","Ghana","Guinea","Guinea-Bissau","Liberia","Mali","Mauritania","Niger","Nigeria","Senegal","Sierra Leone","Togo",
  "Angola","Cameroon","Central African Republic","Chad","Republic of the Congo","Congo","Democratic Republic of the Congo","DR Congo","DRC","Equatorial Guinea","Gabon","Sao Tome and Principe","São Tomé and Príncipe",
  "Burundi","Comoros","Djibouti","Eritrea","Ethiopia","Kenya","Madagascar","Malawi","Mauritius","Mozambique","Rwanda","Seychelles","Somalia","South Sudan","Tanzania","Uganda","Zambia","Zimbabwe",
  "Botswana","Eswatini","Swaziland","Lesotho","Namibia","South Africa",
];

function canonCountry(name) {
  if (!name) return "";
  const n = name.trim();
  const map = {
    "Cape Verde": "Cabo Verde",
    "Ivory Coast": "Cote d'Ivoire",
    "Côte d'Ivoire": "Cote d'Ivoire",
    "DR Congo": "Democratic Republic of the Congo",
    DRC: "Democratic Republic of the Congo",
    Congo: "Republic of the Congo",
    "São Tomé and Príncipe": "Sao Tome and Principe",
    Swaziland: "Eswatini",
  };
  return map[n] || n;
}

const CANON_54 = [
  "Algeria","Egypt","Libya","Morocco","Sudan","Tunisia",
  "Benin","Burkina Faso","Cabo Verde","Cote d'Ivoire","Gambia","Ghana","Guinea","Guinea-Bissau","Liberia","Mali","Mauritania","Niger","Nigeria","Senegal","Sierra Leone","Togo",
  "Angola","Cameroon","Central African Republic","Chad","Republic of the Congo","Democratic Republic of the Congo","Equatorial Guinea","Gabon","Sao Tome and Principe",
  "Burundi","Comoros","Djibouti","Eritrea","Ethiopia","Kenya","Madagascar","Malawi","Mauritius","Mozambique","Rwanda","Seychelles","Somalia","South Sudan","Tanzania","Uganda","Zambia","Zimbabwe",
  "Botswana","Eswatini","Lesotho","Namibia","South Africa",
];

const exportPath = "C:/Users/Administrator/Downloads/ladhaquest-export-2026-12-18.json";
const exportData = JSON.parse(readFileSync(exportPath, "utf8"));
const offline = exportData.offlineRecipes || [];
const recent = exportData.recentlyViewed || [];

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,is_african,continent,status,noindex,image_url,category&status=eq.published"
);

const publishedAfrican = recipes.filter(
  (r) => r.is_african === true || r.continent === "Africa"
);

const countByCountry = new Map();
for (const r of publishedAfrican) {
  const c = canonCountry(r.country);
  if (!c) continue;
  countByCountry.set(c, (countByCountry.get(c) || 0) + 1);
}

const coverageRows = CANON_54.map((name) => ({
  name,
  count: countByCountry.get(name) || 0,
})).sort((a, b) => a.count - b.count || a.name.localeCompare(b.name));

const missingCountries = coverageRows.filter((r) => r.count === 0);
const thinCountries = coverageRows.filter((r) => r.count > 0 && r.count < 8);

const claimedP1 = [
  "Nyama Choma",
  "Bobotie",
  "Attiéké",
  "Attieke",
  "Thieboudienne",
  "Ndolé",
  "Ndole",
  "Cachupa",
  "Muamba de Galinha",
  "Egusi",
  "Suya",
  "Doro Wat",
  "Doro Wat",
  "Koshari",
  "Kisra",
  "Ful Medames",
];

function findByName(q) {
  const nq = q.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return recipes
    .filter((r) => {
      const n = `${r.name || ""} ${r.slug || ""}`.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
      return n.includes(nq);
    })
    .map((r) => ({ slug: r.slug, name: r.name, country: r.country, is_african: r.is_african, noindex: r.noindex }));
}

const p1Lookup = Object.fromEntries(claimedP1.map((q) => [q, findByName(q)]));

const offlineCountries = [...new Set(offline.map((r) => r.country).filter(Boolean))];
const recentCountries = [...new Set(recent.map((r) => r.country).filter(Boolean))];
const offlineAfrican = offlineCountries.filter((c) => CANON_54.includes(canonCountry(c)));

const exportSlugs = [...new Set([...offline, ...recent].map((r) => r.slug))];
const catalogBySlug = new Map(recipes.map((r) => [r.slug, r]));
const exportSlugStatus = exportSlugs.map((slug) => {
  const hit = catalogBySlug.get(slug);
  return {
    slug,
    inPublishedCatalog: Boolean(hit),
    catalogName: hit?.name || null,
    catalogCountry: hit?.country || null,
  };
});

const globalPublished = recipes.filter(
  (r) => r.country === "Global" || r.is_african === false
);

const nameDupes = new Map();
for (const r of publishedAfrican) {
  const keyName = `${(r.name || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${canonCountry(r.country)}`;
  if (!nameDupes.has(keyName)) nameDupes.set(keyName, []);
  nameDupes.get(keyName).push({ slug: r.slug, name: r.name, country: r.country });
}
const exactNameDupes = [...nameDupes.values()].filter((g) => g.length > 1);

const imageHosts = {};
for (const r of publishedAfrican) {
  const host = (() => {
    try {
      return r.image_url ? new URL(r.image_url).hostname : "(none)";
    } catch {
      return "(invalid)";
    }
  })();
  imageHosts[host] = (imageHosts[host] || 0) + 1;
}

const missingImages = publishedAfrican.filter((r) => !r.image_url).length;
const unsplash = publishedAfrican.filter((r) => (r.image_url || "").includes("unsplash.com")).length;
const flickr = publishedAfrican.filter((r) => (r.image_url || "").includes("flickr.com")).length;

const moroccoCount = countByCountry.get("Morocco") || 0;

const report = {
  generatedAt: new Date().toISOString(),
  export: {
    source: exportData.source,
    exportedAt: exportData.exportedAt,
    offlineCount: offline.length,
    recentlyViewedCount: recent.length,
    recipeBoxEntries: (exportData.recipeBox?.entries || []).length,
    offlineCountries,
    offlineAfricanCountryCount: offlineAfrican.length,
    recentlyViewedCountries: recentCountries,
    moroccoOffline: offline.filter((r) => r.country === "Morocco").length,
    globalOffline: offline.filter((r) => r.country === "Global").map((r) => r.slug),
    duplicateConceptsInOffline: [
      offline.filter((r) => /fufu/i.test(r.name) || /fufu/i.test(r.slug)),
      offline.filter((r) => /injera/i.test(r.name) || /injera/i.test(r.slug)),
      offline.filter((r) => /abacha/i.test(r.name) || /abacha/i.test(r.slug)),
    ],
    exportSlugStatus,
  },
  catalog: {
    publishedTotal: recipes.length,
    publishedAfrican: publishedAfrican.length,
    countriesWithRecipes: coverageRows.filter((r) => r.count > 0).length,
    missingCountries,
    thinCountries,
    moroccoCount,
    moroccoShare: publishedAfrican.length
      ? Number(((moroccoCount / publishedAfrican.length) * 100).toFixed(2))
      : 0,
    coverageRows: coverageRows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    globalOrNonAfricanPublished: globalPublished.length,
    missingImages,
    unsplashImages: unsplash,
    flickrImages: flickr,
    imageHosts,
    exactNameCountryDupes: exactNameDupes.slice(0, 80),
    exactNameCountryDupeGroups: exactNameDupes.length,
  },
  claimedP1Lookup: p1Lookup,
};

const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, "ladhaquest-culinary-gap-live-audit.json");
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  wrote: outPath,
  publishedTotal: report.catalog.publishedTotal,
  publishedAfrican: report.catalog.publishedAfrican,
  countriesWithRecipes: report.catalog.countriesWithRecipes,
  missingCountries: report.catalog.missingCountries,
  thinCount: report.catalog.thinCountries.length,
  moroccoCount: report.catalog.moroccoCount,
  moroccoShare: report.catalog.moroccoShare,
  globalOrNonAfricanPublished: report.catalog.globalOrNonAfricanPublished,
  missingImages: report.catalog.missingImages,
  unsplashImages: report.catalog.unsplashImages,
  exactNameCountryDupeGroups: report.catalog.exactNameCountryDupeGroups,
  p1Hits: Object.fromEntries(Object.entries(p1Lookup).map(([k, v]) => [k, v.length])),
  exportSlugsMissingFromPublished: exportSlugStatus.filter((s) => !s.inPublishedCatalog).map((s) => s.slug),
}, null, 2));
