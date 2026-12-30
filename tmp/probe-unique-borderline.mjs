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

const slugs = [
  "laoka-madagascar",
  "pepesup-equatorial-guinea",
  "pepesoup-carne-eq-guinea",
  "matooke-groundnut-sauce-uganda",
  "matoke-uganda",
  "matoke-with-beef-stew",
  "cassava-groundnut-uganda",
  "groundnut-soup-uganda",
  "fish-curry-east-africa",
  "mchuzi-wa-samaki-tanzania",
  "maharage-ya-nazi-tanzania",
  "coconut-bean-soup-tanzania",
  "masa-waina-nigeria-north",
  "masa-nigeria",
  "matapa-mozambique",
  "matata-mozambique",
  "spinach-stew-car",
  "ngunza-car-central-african-republic",
  "millet-porridge-horn-africa",
  "gaat-ethiopia",
  "genfo-ethiopia",
  "moimoi-pap-ng",
  "moi-moi-nigeria",
  "moin-moin-nigeria",
  "tibs-ethiopia",
  "tibs-sizzling-ethiopian",
  "ndiwo-ya-khwanya-malawi",
  "ntedza-ndi-khwanya-malawi",
  "nsima-ndiwo-malawi",
  "bitterleaf-soup-cameroon",
  "ndole-cameroon",
  "chimodho-zimbabwe",
  "chimodzi-zimbabwe",
  "smoked-fish-saka-saka-congo",
  "saka-saka-congo",
  "smoked-fish-republic-of-the-congo",
  "wali-na-maharage-ya-nazi",
  "ugali-tanzania",
  "posho-uganda",
  "mandazi-kenya",
  "chapati-tanzania",
  "pumpkin-chapati-uganda",
];

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,summary,image_url,country_id,geo_scope,content_rights_status,is_african,ingredients,steps,prep_time_minutes,cook_time_minutes,servings,category"
);
const bySlug = new Map(recipes.map((r) => [r.slug, r]));
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);

const countries = [
  "Madagascar",
  "Equatorial Guinea",
  "Uganda",
  "Tanzania",
  "Nigeria",
  "Mozambique",
  "Central African Republic",
  "Ethiopia",
  "Malawi",
  "Cameroon",
  "Zimbabwe",
  "Republic of the Congo",
  "Gabon",
];

const sample = recipes.find((r) => r.slug === "nyembwe-chicken-gabon");
const out = {
  generatedAt: new Date().toISOString(),
  sampleKeys: sample ? Object.keys(sample) : [],
  targeted: slugs.map((s) => {
    const r = bySlug.get(s);
    return r
      ? {
          slug: r.slug,
          name: r.name,
          country: r.country,
          status: r.status,
          noindex: r.noindex,
          summary: r.summary,
        }
      : { slug: s, missing: true };
  }),
  publishedByCountry: Object.fromEntries(
    countries.map((c) => [
      c,
      published.filter((r) => r.country === c).map((r) => `${r.slug}|${r.name}`),
    ])
  ),
};
writeFileSync("output/unique-borderline.json", JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      targeted: out.targeted,
      publishedCounts: Object.fromEntries(
        countries.map((c) => [c, out.publishedByCountry[c].length])
      ),
    },
    null,
    2
  )
);
