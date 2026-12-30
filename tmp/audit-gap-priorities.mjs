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
    if (data.length < 1000) break;
  }
  return rows;
}

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,is_african,continent,status,noindex,image_url,category,summary,prep_time,cook_time,servings,ingredients,steps,content_rights_status"
);

const publicRecipes = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const drafts = recipes.filter((r) => r.status !== "published" || r.noindex === true);

function canon(c) {
  const map = {
    "Cape Verde": "Cabo Verde",
    "Ivory Coast": "Cote d'Ivoire",
    "Côte d'Ivoire": "Cote d'Ivoire",
    SY: "Seychelles",
    Swaziland: "Eswatini",
  };
  return map[c] || c;
}

const messyCountries = {};
for (const r of recipes) {
  const c = r.country || "(null)";
  if (!messyCountries[c]) messyCountries[c] = { all: 0, public: 0 };
  messyCountries[c].all += 1;
  if (r.status === "published" && r.noindex !== true) messyCountries[c].public += 1;
}

const oddCountries = Object.entries(messyCountries)
  .filter(([c]) =>
    ["SY", "Nigeria/Japan", "Cape Verde", "Cabo Verde", "Ivory Coast", "Cote d'Ivoire", "Côte d'Ivoire", "Global", "Congo", "DRC"].includes(c)
  )
  .map(([country, counts]) => ({ country, ...counts }));

const injeraLike = recipes
  .filter((r) => /injera/i.test(`${r.slug} ${r.name}`))
  .map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    status: r.status,
    noindex: r.noindex,
    is_african: r.is_african,
    rights: r.content_rights_status,
    hasImage: Boolean(r.image_url),
    hasSummary: Boolean(r.summary),
    hasTimes: r.prep_time != null && r.cook_time != null,
    hasServings: r.servings != null,
    ingredientCount: Array.isArray(r.ingredients) ? r.ingredients.length : 0,
    stepCount: Array.isArray(r.steps) ? r.steps.length : 0,
  }));

const flagships = [
  "injera","doro-wat-ethiopia","nyma-choma","nyama-choma","bobotie","egusi-soup-nigeria","suya","thieboudienne","ndole","cachupa","jollof-rice-nigeria","attieke",
];
const flagshipLookup = recipes
  .filter((r) => flagships.some((f) => (r.slug || "").includes(f.replace("nyma-choma", "nyama-choma")) || (r.name || "").toLowerCase().includes(f.split("-")[0])))
  .filter((r) => /injera|doro wat|nyama choma|bobotie|egusi|suya|thieboudienne|ndol|cachupa|jollof|atti[eé]k/i.test(`${r.slug} ${r.name}`))
  .map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    status: r.status,
    noindex: r.noindex,
    is_african: r.is_african,
    rights: r.content_rights_status,
  }));

const thin = ["Rwanda", "Eritrea", "Somalia", "Djibouti", "South Sudan", "Burundi", "Chad", "Democratic Republic of the Congo"];
const thinDetail = thin.map((country) => {
  const all = recipes.filter((r) => r.country === country);
  const pub = all.filter((r) => r.status === "published" && r.noindex !== true);
  const draftReady = all.filter((r) => {
    if (r.status === "published" && r.noindex !== true) return false;
    const ings = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
    const steps = Array.isArray(r.steps) ? r.steps.length : 0;
    return r.image_url && r.summary && ings >= 3 && steps >= 3 && r.is_african !== false;
  });
  return {
    country,
    public: pub.length,
    total: all.length,
    drafts: all.length - pub.length,
    draftReadyToPublish: draftReady.length,
    publicNames: pub.map((r) => r.name),
    readyDrafts: draftReady.slice(0, 12).map((r) => ({ slug: r.slug, name: r.name, status: r.status, noindex: r.noindex })),
  };
});

const publicNameDupes = new Map();
for (const r of publicRecipes) {
  const key = `${(r.name || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${canon(r.country)}`;
  if (!publicNameDupes.has(key)) publicNameDupes.set(key, []);
  publicNameDupes.get(key).push({ slug: r.slug, name: r.name, country: r.country });
}
const publicDupes = [...publicNameDupes.values()].filter((g) => g.length > 1);

const rights = {};
for (const r of recipes) {
  const k = r.content_rights_status || "(null)";
  rights[k] = (rights[k] || 0) + 1;
}

const draftReadyAll = drafts.filter((r) => {
  const ings = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
  const steps = Array.isArray(r.steps) ? r.steps.length : 0;
  return (
    r.is_african !== false &&
    r.country &&
    r.country !== "Global" &&
    r.image_url &&
    r.summary &&
    ings >= 3 &&
    steps >= 3 &&
    r.prep_time != null &&
    r.cook_time != null &&
    r.servings != null
  );
});

const out = {
  oddCountries,
  injeraLike,
  flagshipLookup,
  thinDetail,
  publicDupeGroups: publicDupes.length,
  publicDupes,
  rights,
  draftReadyCount: draftReadyAll.length,
  draftReadySample: draftReadyAll.slice(0, 25).map((r) => ({ slug: r.slug, name: r.name, country: r.country, status: r.status, noindex: r.noindex })),
};

writeFileSync(resolve(root, "output/ladhaquest-gap-priorities.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  oddCountries,
  injeraLike,
  thinDetail: thinDetail.map((t) => ({ country: t.country, public: t.public, total: t.total, drafts: t.drafts, draftReadyToPublish: t.draftReadyToPublish })),
  publicDupeGroups: publicDupes.length,
  publicDupes,
  rights,
  draftReadyCount: draftReadyAll.length,
  flagshipUnpublished: flagshipLookup.filter((f) => f.status !== "published" || f.noindex === true),
}, null, 2));
