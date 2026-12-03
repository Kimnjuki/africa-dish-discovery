/**
 * Research Wikimedia Commons candidates for Morocco recipes with null image_url.
 * Outputs ranked CC candidates (no Unsplash) for human/curated backfill.
 *
 * Usage: node scripts/_research-morocco-commons.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const envPath = path.join(root, ".env");
const env = Object.fromEntries(
  fs
    .readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      let v = l.slice(i + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      return [l.slice(0, i).trim(), v];
    })
);

const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const UA = "AfricaDishDiscovery/1.0 (morocco-image-research; educational)";

/** Curated search queries per slug — Maghrebi-aware, avoid generic soup bias */
const QUERY_MAP = {
  "adas-lentil-stew-morocco": [
    "adas Morocco lentils",
    "soupe lentilles Maroc",
    "Moroccan lentil soup",
  ],
  "amlou-morocco": ["amlou", "amlou argan Morocco", "amlu almond paste"],
  "bakoula-morocco": ["bakoula", "bakola Morocco", "mallow Morocco salad"],
  "bissara-morocco": ["bissara", "besara Morocco", "fava bean soup Morocco"],
  "briouat-aux-amandes-morocco": [
    "briouat almonds",
    "briwat amandes Maroc",
    "Moroccan almond briouat",
  ],
  "brochettes-morocco": ["brochettes Maroc", "Moroccan kebab skewers", "brochette Marocain"],
  "chicken-preserved-lemon-olives-tagine-morocco": [
    "chicken tagine lemon olives",
    "tagine poulet citron olives",
    "Djaj Mqualli",
  ],
  "chicken-turkey-almonds-onions-morocco": [
    "tfaya chicken",
    "poulet aux amandes Maroc",
    "chicken almonds onions Morocco",
  ],
  "chorba-morocco": ["chorba Morocco", "shorba Maghreb", "chorba Maroc"],
  "fish-chermoula-morocco": [
    "poisson chermoula",
    "fish chermoula Morocco",
    "sardines chermoula",
  ],
  "ghriba-morocco": ["ghriba", "ghoriba Morocco", "Moroccan ghriba cookies"],
  "kaab-el-ghzal-morocco": [
    "cornes de gazelle",
    "kaab el ghzal",
    "gazelle horns pastry",
  ],
  "kefta-mkaouara-morocco": [
    "kefta tagine",
    "kefta mkaouara",
    "meatballs egg tagine Morocco",
  ],
  "lamb-prunes-almonds-tagine-morocco": [
    "lamb tagine prunes",
    "tagine agneau pruneaux",
    "tagine pruneaux amandes",
  ],
  "lben-morocco": ["lben Morocco", "leben Maghreb", "buttermilk Morocco"],
  "makrout-morocco": ["makrout", "makroud Morocco", "makroudh date"],
  "marinated-olives-morocco": [
    "olives marinated Morocco",
    "olives marinées Maroc",
    "Moroccan olives",
  ],
  "merguez-morocco": ["merguez", "merguez Morocco", "merguez grill"],
  "mhancha-morocco": ["mhancha", "m'hancha", "snake pastry Morocco almond"],
  "mlaoui-morocco": ["mlaoui", "miloui Morocco", "Moroccan layered flatbread"],
  "moroccan-almond-milk-morocco": ["almond milk Morocco", "lait d'amande Maroc"],
  "moroccan-avocado-juice-morocco": ["avocado juice Morocco", "jus avocat Maroc"],
  "moroccan-bocadillo-sandwiches-morocco": [
    "bocadillo Morocco",
    "sandwich Marocain",
    "Moroccan sandwich",
  ],
  "moroccan-cooked-vegetable-salads-morocco": [
    "Moroccan vegetable salad",
    "salade cuite Maroc",
    "zaalouk taktouka",
  ],
  "moroccan-fresh-orange-juice-morocco": [
    "orange juice Morocco",
    "jus d'orange Maroc",
    "Moroccan oranges juice",
  ],
  "moroccan-herbal-infusions-morocco": [
    "Moroccan mint tea",
    "thé à la menthe Maroc",
    "herbal tea Morocco",
  ],
  "moroccan-pickled-vegetables-morocco": [
    "pickled vegetables Morocco",
    "légumes marinés Maroc",
    "Moroccan pickles",
  ],
  "msemen-sandwiches-morocco": ["msemen", "msemmen Morocco", "rghaif sandwich"],
  "nous-nous-morocco": ["nous-nous café Maroc", "café au lait Morocco", "Moroccan coffee milk"],
  "raib-morocco": ["raib Morocco", "yaourt Maroc", "Moroccan yogurt"],
  "rfissa-morocco": ["rfissa", "rfissa Morocco", "trid chicken Morocco"],
  "rghaif-morocco": ["rghaif", "rghayef Morocco", "msemen flatbread"],
  "sfenj-morocco": ["sfenj", "sfinge Morocco", "Moroccan doughnut"],
  "stuffed-sardines-morocco": [
    "sardines farcies Maroc",
    "stuffed sardines Morocco",
    "sardines Morocco grilled",
  ],
  "taktouka-morocco": ["taktouka", "taktouka Morocco", "pepper tomato salad Morocco"],
  "tchoutchouka-morocco": ["chakchouka Morocco", "shakshuka Maghreb", "tchoutchouka"],
  "vegetable-tagine-morocco": [
    "vegetable tagine Morocco",
    "tagine légumes Maroc",
    "Moroccan vegetable tajine",
  ],
  "zaalouk-morocco": ["zaalouk", "zaalouk Morocco", "eggplant salad Morocco"],
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function commonsSearch(query, limit = 8) {
  const api =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrlimit: String(limit),
      gsrnamespace: "6",
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata|user",
      iiurlwidth: "1280",
    });
  const res = await fetch(api, { headers: { "User-Agent": UA } });
  if (!res.ok) return [];
  const data = await res.json();
  const pages = data?.query?.pages || {};
  return Object.values(pages)
    .map((p) => {
      const info = p.imageinfo?.[0];
      if (!info) return null;
      const meta = info.extmetadata || {};
      const license = meta.LicenseShortName?.value || meta.License?.value || "";
      const artist = (meta.Artist?.value || info.user || "").replace(/<[^>]+>/g, "").trim();
      const credit = (meta.Credit?.value || "").replace(/<[^>]+>/g, "").trim();
      const desc = (meta.ImageDescription?.value || p.title || "")
        .replace(/<[^>]+>/g, "")
        .trim()
        .slice(0, 200);
      return {
        title: p.title,
        url: info.thumburl || info.url,
        fullUrl: info.url,
        width: info.thumbwidth || info.width,
        height: info.thumbheight || info.height,
        size: info.size,
        mime: info.mime,
        license,
        artist,
        credit,
        description: desc,
      };
    })
    .filter(Boolean)
    .filter((c) => {
      const lic = (c.license || "").toLowerCase();
      // Prefer clearly free licenses
      if (!lic) return true;
      if (lic.includes("fair use") || lic.includes("nonfree")) return false;
      return true;
    });
}

async function openverseSearch(query, limit = 5) {
  const api =
    "https://api.openverse.org/v1/images/?" +
    new URLSearchParams({
      q: query,
      license_type: "commercial,modification",
      source: "wikimedia,flickr",
      page_size: String(limit),
    });
  try {
    const res = await fetch(api, { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((r) => ({
      title: r.title,
      url: r.url,
      fullUrl: r.url,
      width: r.width,
      height: r.height,
      license: r.license,
      artist: r.creator || "",
      credit: r.attribution || "",
      description: (r.title || "").slice(0, 200),
      source: "openverse",
      foreign_landing_url: r.foreign_landing_url,
    }));
  } catch {
    return [];
  }
}

function scoreCandidate(c, dishName) {
  let s = 0;
  const blob = `${c.title} ${c.description} ${c.artist}`.toLowerCase();
  const nameBits = dishName.toLowerCase().split(/[\s()\-_/]+/).filter((w) => w.length > 3);
  for (const bit of nameBits) {
    if (blob.includes(bit)) s += 3;
  }
  for (const kw of [
    "morocco",
    "maroc",
    "moroccan",
    "maghreb",
    "tagine",
    "tajine",
    "couscous",
  ]) {
    if (blob.includes(kw)) s += 2;
  }
  // Penalize unrelated
  for (const bad of ["soup kitchen", "person portrait", "map of", "flag of", "logo"]) {
    if (blob.includes(bad)) s -= 5;
  }
  if ((c.width || 0) >= 800) s += 1;
  if ((c.license || "").toLowerCase().includes("cc")) s += 1;
  return s;
}

const invPath = path.join(root, "output", "morocco-image-inventory.json");
const inv = JSON.parse(fs.readFileSync(invPath, "utf8"));
const nullSlugs = (inv.nullSlugs || []).map((x) => (typeof x === "string" ? x : x.slug));

// Fetch recipe names for nulls
const res = await fetch(
  `${url}/rest/v1/recipes?select=id,name,slug,country,tags&country=eq.Morocco&order=name.asc&limit=500`,
  { headers }
);
const all = await res.json();
const bySlug = Object.fromEntries(all.map((r) => [r.slug, r]));

const report = [];
for (const slug of nullSlugs) {
  const recipe = bySlug[slug];
  if (!recipe) {
    report.push({ slug, error: "not found" });
    continue;
  }
  const queries = QUERY_MAP[slug] || [recipe.name, `${recipe.name} Morocco`];
  const seen = new Set();
  const candidates = [];
  for (const q of queries) {
    const commons = await commonsSearch(q, 6);
    await sleep(350);
    for (const c of commons) {
      const key = (c.fullUrl || c.url).split("?")[0];
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({ ...c, query: q, source: "commons" });
    }
    const ov = await openverseSearch(q, 4);
    await sleep(250);
    for (const c of ov) {
      const key = (c.fullUrl || c.url).split("?")[0];
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push({ ...c, query: q });
    }
  }
  candidates.sort((a, b) => scoreCandidate(b, recipe.name) - scoreCandidate(a, recipe.name));
  const top = candidates.slice(0, 6).map((c) => ({
    ...c,
    score: scoreCandidate(c, recipe.name),
  }));
  report.push({
    id: recipe.id,
    slug,
    name: recipe.name,
    queries,
    candidateCount: candidates.length,
    top,
  });
  console.log(
    `${slug}: ${candidates.length} candidates, best=${top[0]?.title || "NONE"} (score ${top[0]?.score ?? "-"})`
  );
}

const out = path.join(root, "output", "morocco-commons-research.json");
fs.writeFileSync(
  out,
  JSON.stringify({ generatedAt: new Date().toISOString(), count: report.length, dishes: report }, null, 2)
);
console.log(JSON.stringify({ out, dishes: report.length }, null, 2));
