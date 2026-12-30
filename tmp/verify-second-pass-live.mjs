import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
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

const published = await fetchAll(
  "recipes?select=id,slug,name,country,image_url,status,noindex&status=eq.published&noindex=eq.false"
);
const byCountry = {};
for (const r of published) {
  byCountry[r.country] = (byCountry[r.country] || 0) + 1;
}

const watch = [
  "chipsi-mayai-tanzanian-omelette",
  "ndizi-nyama-tanzania",
  "luwombo-uganda",
  "feuilles-de-manioc-gabon-gabon",
  "kuku-paka-tanzania",
  "nsenene-uganda",
  "uji-tanzania",
  "delele-zambia",
  "koko-ya-setswana-botswana",
  "plantain-fritters-gabon",
  "muchomo-uganda",
  "posho-uganda",
  "bush-meat-stew-gabon",
  "viande-bouchanee-congo",
  "mikate-ya-congo-republic-of-the-congo",
];
const watched = Object.fromEntries(
  watch.map((slug) => {
    const row = published.find((r) => r.slug === slug);
    return [slug, row ? { name: row.name, country: row.country, image_url: row.image_url } : null];
  })
);

const repair = JSON.parse(readFileSync(resolve(root, "output/image-relevance-repair.json"), "utf8"));
const mismatches = [];
for (const row of repair.filled || []) {
  const live = published.find((r) => r.id === row.id);
  if (!live) continue;
  if (live.image_url !== row.to) {
    mismatches.push({
      slug: row.slug,
      expected: row.to,
      live: live.image_url,
      title: row.title,
    });
  }
}

const imgDir = resolve(root, "tmp/repair-thumbs");
mkdirSync(imgDir, { recursive: true });
const thinSlugs = (repair.filled || [])
  .filter((r) => ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"].includes(r.country))
  .map((r) => r.slug);
const extra = [
  "nsenene-uganda",
  "uji-tanzania",
  "kuku-paka-tanzania",
  "bush-meat-stew-gabon",
  "viande-bouchanee-congo",
];
const downloadSlugs = [...new Set([...thinSlugs, ...extra])];
const downloaded = [];
for (const slug of downloadSlugs) {
  const row = published.find((r) => r.slug === slug);
  if (!row?.image_url) continue;
  try {
    const res = await fetch(row.image_url, { headers: { "User-Agent": "LadhaQuestVerify/1.0" } });
    if (!res.ok) {
      downloaded.push({ slug, ok: false, status: res.status, url: row.image_url });
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const ext = (row.image_url.split("?")[0].match(/\.(jpe?g|png|webp)$/i) || [, "jpg"])[1];
    const path = resolve(imgDir, `${slug}.${ext}`);
    writeFileSync(path, buf);
    downloaded.push({ slug, ok: true, bytes: buf.length, path, url: row.image_url });
  } catch (e) {
    downloaded.push({ slug, ok: false, error: String(e), url: row.image_url });
  }
}

const out = {
  published: published.length,
  countries: Object.keys(byCountry).length,
  gabon: byCountry.Gabon || 0,
  congo: byCountry["Republic of the Congo"] || 0,
  tanzania: byCountry.Tanzania || 0,
  uganda: byCountry.Uganda || 0,
  capeVerde: byCountry["Cape Verde"] || byCountry["Cabo Verde"] || 0,
  watched,
  reportMismatches: mismatches,
  downloaded,
};
writeFileSync(resolve(root, "output/second-pass-live-verify.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
