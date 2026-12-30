import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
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

const countries = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda", "Kenya"];
const or = countries.map((c) => `country.eq.${encodeURIComponent(c)}`).join(",");
const recipes = await fetchAll(
  `recipes?select=id,slug,name,country,status,noindex,image_url,summary,content_rights_status,country_id,geo_scope&or=(${or})`
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const pack = JSON.parse(readFileSync(resolve(root, "data/thin-hub-depth-pack.json"), "utf8"));

function norm(s) {
  return String(s || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const packHits = pack.recipes.map((p) => {
  const hits = recipes.filter(
    (r) =>
      r.slug === p.slug ||
      (norm(r.name) === norm(p.name) && r.country === p.country) ||
      (norm(r.name).includes(norm(p.name)) && r.country === p.country)
  );
  return {
    slug: p.slug,
    name: p.name,
    country: p.country,
    hits: hits.map((h) => `${h.status}${h.noindex ? "/noindex" : ""}:${h.slug}|${h.name}|${h.country}`),
  };
});

const imageDupes = {};
for (const r of published.filter((x) => countries.slice(0, 4).includes(x.country))) {
  const k = String(r.image_url || "").split("?")[0];
  imageDupes[k] = imageDupes[k] || [];
  imageDupes[k].push(`${r.country}:${r.slug}`);
}

const out = {
  publishedByCountry: Object.fromEntries(
    countries.map((c) => [
      c,
      published
        .filter((r) => r.country === c)
        .map((r) => ({ slug: r.slug, name: r.name, image_url: r.image_url, summary: String(r.summary || "").slice(0, 120) })),
    ])
  ),
  packHits: packHits.filter((p) => p.hits.length),
  packClear: packHits.filter((p) => !p.hits.length).map((p) => p.slug),
  sharedImages: Object.entries(imageDupes)
    .filter(([, v]) => v.length > 1)
    .map(([url, slugs]) => ({ url, slugs })),
  mismatchSlugs: [
    "bush-meat-stew-gabon",
    "flan-de-coco-gabon",
    "fumbwa-gabonese-gabon",
    "saka-saka-congo",
    "poulet-moambe-congo",
    "bean-and-plantain-stew",
    "loso-na-madesu-republic-of-the-congo",
    "kuku-paka-tanzania",
    "uji-tanzania",
    "mkate-mayai",
    "zanzibar-pizza-tanzania",
    "coconut-bean-soup-tanzania",
    "mchuzi-wa-samaki-tanzania",
    "mishkaki-tanzania",
    "rolex-uganda",
    "malewa-smoked-bamboo-uganda",
    "nsenene-uganda",
    "luwombo-nsenene-uganda",
    "ugandan-milk-liver-uganda",
    "queen-cake-uganda",
    "barafu-uganda",
    "kabelo-uganda",
  ].map((slug) => {
    const r = recipes.find((x) => x.slug === slug);
    return r ? { slug, name: r.name, country: r.country, image_url: r.image_url } : { slug, missing: true };
  }),
};
writeFileSync(resolve(root, "output/depth-hubs-live-snapshot.json"), JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      counts: Object.fromEntries(countries.map((c) => [c, published.filter((r) => r.country === c).length])),
      packHits: out.packHits,
      packClear: out.packClear.length,
      sharedImages: out.sharedImages,
      mismatchSlugs: out.mismatchSlugs,
    },
    null,
    2
  )
);
