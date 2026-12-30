import { readFileSync, writeFileSync, existsSync } from "node:fs";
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
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function fetchAll(path) {
  const rows = [];
  for (let from = 0; from < 40000; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { ...headers, Range: `${from}-${from + 999}`, Prefer: "count=exact" },
    });
    if (!res.ok) throw new Error(`${path} -> ${res.status}: ${await res.text()}`);
    const data = await res.json();
    rows.push(...data);
    if (from === 0) console.error(path.split("?")[0], res.headers.get("content-range"));
    if (data.length < 1000) break;
  }
  return rows;
}

const all = await fetchAll(
  "recipes?select=id,slug,name,country,is_african,continent,status,noindex,image_url,category"
);
const dishes = await fetchAll("dishes?select=id,slug,name,country");

const byStatus = {};
for (const r of all) {
  const k = `${r.status || "null"}|noindex=${r.noindex === true}`;
  byStatus[k] = (byStatus[k] || 0) + 1;
}

const publicRecipes = all.filter((r) => r.status === "published" && r.noindex !== true);
const publicAfrican = publicRecipes.filter((r) => r.is_african === true || r.continent === "Africa");
const publicGlobal = publicRecipes.filter((r) => r.country === "Global" || r.is_african === false);

const exportSlugs = [
  "kini-mali","daraba-car","gravana-rum-sao-tome-and-principe","puré-de-plátano-verde-equatorial-guinea",
  "fufu-gh","biryani-yapwani-tanzania","mchuzi-biringani-tanzania","gomen-ethiopia","cacana-com-amendoim-mozambique",
  "injera","crispy-onions-egypt-mina","vanilla-roasted-figs-egypt-mina","german-beef-and-cabbage-soup-soup",
  "ethiopian-injera","millet-porridge-horn-africa","pumpkin-and-coconut-cream-soup-soup","chile-oil-egypt-mina",
  "jollof-rice-nigeria","ugandan-rolex","djouka-mali","abacha-nigeria","abacha-ng","fufu-ghana",
];

const bySlug = new Map(all.map((r) => [r.slug, r]));
const slugLookup = exportSlugs.map((slug) => {
  const r = bySlug.get(slug);
  return r
    ? { slug, found: true, name: r.name, country: r.country, status: r.status, noindex: r.noindex, is_african: r.is_african }
    : { slug, found: false };
});

const countryCounts = {};
for (const r of publicAfrican) {
  const c = r.country || "(none)";
  countryCounts[c] = (countryCounts[c] || 0) + 1;
}

const out = {
  totals: {
    recipesAll: all.length,
    dishesAll: dishes.length,
    publicRecipes: publicRecipes.length,
    publicAfrican: publicAfrican.length,
    publicGlobalOrNonAfrican: publicGlobal.length,
    byStatus,
  },
  publicCountryCounts: Object.entries(countryCounts)
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => a.count - b.count || a.country.localeCompare(b.country)),
  slugLookup,
  publicGlobalSample: publicGlobal.slice(0, 30).map((r) => ({ slug: r.slug, name: r.name, country: r.country, is_african: r.is_african })),
};

writeFileSync(resolve(root, "output/ladhaquest-catalog-gate-audit.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  totals: out.totals,
  thinnest: out.publicCountryCounts.slice(0, 12),
  fattest: [...out.publicCountryCounts].sort((a, b) => b.count - a.count).slice(0, 8),
  missingExportSlugs: slugLookup.filter((s) => !s.found),
  unpublishedOrNoindexExport: slugLookup.filter((s) => s.found && (s.status !== "published" || s.noindex === true)),
}, null, 2));
