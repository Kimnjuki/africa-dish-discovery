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

const countries = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const published = await fetchAll(
  "recipes?select=id,slug,name,country,image_url,summary&status=eq.published&noindex=eq.false"
);
const thin = published.filter((r) => countries.includes(r.country));
const live = JSON.parse(readFileSync(resolve(root, "output/depth-unique-drafts-live.json"), "utf8"));
const newly = new Set([
  ...(live.publishedThin || []).map((r) => r.slug),
  ...(live.publishedOther || live.publishedUnique || []).map((r) => r.slug),
]);

const imgDir = resolve(root, "tmp/thin-hub-thumbs");
mkdirSync(imgDir, { recursive: true });

function hostOf(u) {
  try {
    return new URL(u).host;
  } catch {
    return "invalid";
  }
}

const rows = [];
for (const r of thin) {
  const rec = {
    slug: r.slug,
    name: r.name,
    country: r.country,
    newlyPublished: newly.has(r.slug),
    host: hostOf(r.image_url || ""),
    image_url: r.image_url,
    downloaded: false,
  };
  if (r.image_url) {
    try {
      const res = await fetch(r.image_url, { headers: { "User-Agent": "LadhaQuestAudit/1.0" } });
      rec.http = res.status;
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        rec.bytes = buf.length;
        const ext = ((r.image_url.split("?")[0].match(/\.(jpe?g|png|webp|gif)$/i) || [, "jpg"])[1] || "jpg").toLowerCase();
        const path = resolve(imgDir, `${r.country.replace(/\s+/g, "-").toLowerCase()}__${r.slug}.${ext === "jpeg" ? "jpg" : ext}`);
        writeFileSync(path, buf);
        rec.downloaded = true;
        rec.path = path;
      }
    } catch (e) {
      rec.error = String(e);
    }
  }
  rows.push(rec);
}

const byHost = {};
for (const r of rows) byHost[r.host] = (byHost[r.host] || 0) + 1;

const out = {
  generatedAt: new Date().toISOString(),
  count: rows.length,
  byCountry: Object.fromEntries(countries.map((c) => [c, rows.filter((r) => r.country === c).length])),
  byHost,
  newlyPublished: rows.filter((r) => r.newlyPublished).length,
  unsplash: rows.filter((r) => r.host === "images.unsplash.com").map((r) => r.slug),
  failedDownloads: rows.filter((r) => !r.downloaded).map((r) => ({ slug: r.slug, http: r.http, error: r.error })),
  rows,
};
writeFileSync(resolve(root, "output/thin-country-image-audit.json"), JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      count: out.count,
      byCountry: out.byCountry,
      byHost: out.byHost,
      unsplash: out.unsplash,
      failedDownloads: out.failedDownloads,
      newlyPublished: out.newlyPublished,
    },
    null,
    2
  )
);
