import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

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
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SECRET_KEY");
  process.exit(1);
}
const headers = { apikey: key, Authorization: `Bearer ${key}` };
const UA = "LadhaQuestImageRelevance/1.0 (www.ladhaquest.com; hello@ladhaquest.com)";
const countries = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const outDir = resolve("tmp/thin-hub-thumbs-live");
mkdirSync(outDir, { recursive: true });

async function fetchJson(path, extra = {}) {
  const res = await fetch(`${url}${path}`, { headers: { ...headers, ...extra } });
  const text = await res.text();
  return { res, data: text ? JSON.parse(text) : null };
}

const recipes = [];
for (const country of countries) {
  const { res, data } = await fetchJson(
    `/rest/v1/recipes?select=id,slug,name,country,image_url,status,noindex&country=eq.${encodeURIComponent(country)}&status=eq.published&noindex=eq.false&order=name.asc`
  );
  if (!res.ok || !Array.isArray(data)) {
    console.error("query failed", country, res.status, data);
    process.exit(1);
  }
  recipes.push(...data);
  console.log(country, data.length);
}

const published = await fetch(`${url}/rest/v1/recipes?select=id&status=eq.published&noindex=eq.false`, {
  headers: { ...headers, Prefer: "count=exact", Range: "0-0" },
});
console.log("published", published.headers.get("content-range"));

const african = await fetch(
  `${url}/rest/v1/recipes?select=country&status=eq.published&noindex=eq.false&or=(is_african.eq.true,continent.eq.Africa)`,
  { headers: { ...headers, Prefer: "count=exact", Range: "0-0" } }
);
console.log("african", african.headers.get("content-range"));

const countryCounts = {};
for (let from = 0; from < 8000; from += 1000) {
  const { res, data } = await fetchJson(
    `/rest/v1/recipes?select=country&status=eq.published&noindex=eq.false&or=(is_african.eq.true,continent.eq.Africa)`,
    { Range: `${from}-${from + 999}` }
  );
  if (!res.ok || !Array.isArray(data)) break;
  for (const row of data) {
    const c = row.country || "(none)";
    countryCounts[c] = (countryCounts[c] || 0) + 1;
  }
  if (data.length < 1000) break;
}

function hostOf(u) {
  try {
    return new URL(u).host;
  } catch {
    return "(invalid)";
  }
}

function extFrom(mime, u) {
  if (mime?.includes("png")) return "png";
  if (mime?.includes("webp")) return "webp";
  if (mime?.includes("gif")) return "gif";
  const m = String(u).match(/\.(png|webp|gif|jpe?g)(?:\?|$)/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}

const rows = [];
for (const r of recipes) {
  const countrySlug = String(r.country).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  let downloaded = false;
  let http = 0;
  let bytes = 0;
  let path = null;
  let error = null;
  if (!r.image_url) {
    error = "missing-url";
  } else {
    try {
      const res = await fetch(r.image_url, {
        headers: { "User-Agent": UA, Accept: "image/*,*/*" },
        redirect: "follow",
      });
      http = res.status;
      const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      const buf = Buffer.from(await res.arrayBuffer());
      bytes = buf.length;
      if (res.ok && mime.startsWith("image/") && buf.length > 1000) {
        const ext = extFrom(mime, r.image_url);
        path = resolve(outDir, `${countrySlug}__${r.slug}.${ext}`);
        writeFileSync(path, buf);
        downloaded = true;
      } else {
        error = `http ${http} mime ${mime} bytes ${bytes}`;
      }
    } catch (e) {
      error = e.message;
    }
  }
  rows.push({
    slug: r.slug,
    name: r.name,
    country: r.country,
    image_url: r.image_url,
    host: r.image_url ? hostOf(r.image_url) : null,
    downloaded,
    http,
    bytes,
    path,
    error,
  });
  console.log(`${downloaded ? "ok" : "FAIL"} ${r.country} ${r.slug} ${http} ${bytes}`);
}

const byCountry = Object.fromEntries(countries.map((c) => [c, recipes.filter((r) => r.country === c).length]));
const byHost = {};
for (const row of rows) byHost[row.host || "(none)"] = (byHost[row.host || "(none)"] || 0) + 1;

const report = {
  generatedAt: new Date().toISOString(),
  publishedRange: published.headers.get("content-range"),
  africanRange: african.headers.get("content-range"),
  countryCounts,
  byCountry,
  byHost,
  failed: rows.filter((r) => !r.downloaded),
  rows,
};
writeFileSync("output/thin-country-image-audit-live.json", JSON.stringify(report, null, 2));
writeFileSync("tmp/live-depth-hubs.json", JSON.stringify(recipes, null, 2));
console.log(JSON.stringify({ byCountry, byHost, failed: report.failed.length, countries: Object.keys(countryCounts).length }, null, 2));
