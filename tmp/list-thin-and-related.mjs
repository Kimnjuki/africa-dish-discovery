import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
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

const recipes = await fetchAll(
  "recipes?select=slug,name,country,status,noindex,summary,image_url,category"
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);
const thin = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const out = {};
for (const country of thin) {
  out[country] = published
    .filter((r) => r.country === country)
    .map((r) => ({ slug: r.slug, name: r.name, summary: String(r.summary || "").slice(0, 100), image: r.image_url }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const suspects = [
  "coconut-bean-soup-tanzania",
  "mchuzi-wa-samaki-tanzania",
  "pweza-wa-nazi-octopus-zanzibar",
  "urojo-tanzania",
  "urojo-mix-zanzibar-stonetown",
  "saka-saka-congo",
  "pondu-na-ngulu-republic-of-the-congo",
  "smoked-fish-republic-of-the-congo",
  "feuilles-de-manioc-gabon-gabon",
  "nyembwe-chicken-gabon",
  "nyembwe-gabonais-palm-chicken",
  "bushera-uganda",
  "matoke-uganda",
  "luwombo-uganda",
  "luwombo-royal-buganda",
  "ifisashi-zambia",
  "ifisashi-zambian-greens-peanut",
  "dovi-zimbabwe-peanut-stew",
  "banku-ghana",
];
out.suspects = suspects.map((slug) => {
  const r = recipes.find((x) => x.slug === slug);
  return r
    ? { slug, name: r.name, country: r.country, status: r.status, noindex: r.noindex, summary: String(r.summary || "").slice(0, 120) }
    : { slug, missing: true };
});

const compare = JSON.parse(readFileSync(resolve(root, "output/depth-near-dupe-compare.json"), "utf8"));
out.flaggedAll = compare.flagged.map((f) => ({
  slug: f.slug,
  name: f.name,
  country: f.country,
  nearPublic: f.nearPublic,
  nearDrafts: f.nearDrafts,
}));
out.cleanThin = compare.thinRows;

writeFileSync(resolve(root, "output/thin-related-snapshot.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ publishedThin: Object.fromEntries(thin.map((c) => [c, out[c].map((r) => `${r.slug} | ${r.name}`)])), suspects: out.suspects, flaggedCount: out.flaggedAll.length, flagged: out.flaggedAll }, null, 2));
