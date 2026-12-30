import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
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

const WEAK_HOSTS = new Set([
  "images.unsplash.com",
  "encrypted-tbn0.gstatic.com",
  "cdn.tasteatlas.com",
  "images.rawpixel.com",
  "i.pinimg.com",
  "blogger.googleusercontent.com",
  "www.diversityplus.com",
  "img.magnific.com",
  "live.staticflickr.com",
]);

const STOP = new Set(
  "with and the ya wa style recipe soup stew sauce dish african authentic homemade traditional file jpg jpeg png webp wikimedia commons thumb upload".split(
    " "
  )
);

function hostOf(imageUrl) {
  try {
    return new URL(imageUrl).hostname;
  } catch {
    return "(invalid)";
  }
}

function unsplashId(imageUrl) {
  const m = String(imageUrl || "").match(/photo-([0-9a-zA-Z_-]+)/);
  return m ? m[1] : null;
}

function pathTokens(imageUrl) {
  try {
    const path = decodeURIComponent(new URL(imageUrl).pathname);
    return path
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
  } catch {
    return [];
  }
}

function nameTokens(name) {
  return String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

function overlapScore(name, imageUrl) {
  const A = new Set(nameTokens(name));
  const B = new Set(pathTokens(imageUrl));
  if (!A.size || !B.size) return { score: 0, shared: [] };
  const shared = [...A].filter((t) => B.has(t));
  return { score: shared.length / A.size, shared };
}

function baseUrl(imageUrl) {
  try {
    const u = new URL(imageUrl);
    return `${u.origin}${u.pathname}`;
  } catch {
    return String(imageUrl || "").split("?")[0];
  }
}

const recipes = await fetchAll(
  "recipes?select=id,slug,name,country,status,noindex,image_url,category"
);
const published = recipes.filter((r) => r.status === "published" && r.noindex !== true);

const hosts = {};
for (const r of published) {
  const host = r.image_url ? hostOf(r.image_url) : "(none)";
  hosts[host] = (hosts[host] || 0) + 1;
}

const byBase = new Map();
for (const r of published) {
  if (!r.image_url) continue;
  const keyUrl = /unsplash\.com/i.test(r.image_url) ? `unsplash:${unsplashId(r.image_url) || r.image_url}` : baseUrl(r.image_url);
  if (!byBase.has(keyUrl)) byBase.set(keyUrl, []);
  byBase.get(keyUrl).push({ slug: r.slug, name: r.name, country: r.country, image_url: r.image_url });
}
const duplicateGroups = [...byBase.entries()]
  .filter(([, rows]) => rows.length > 1)
  .sort((a, b) => b[1].length - a[1].length)
  .map(([keyUrl, rows]) => ({ key: keyUrl, count: rows.length, recipes: rows }));

const unsplash = published.filter((r) => /unsplash\.com/i.test(r.image_url || ""));
const weakHost = published.filter((r) => WEAK_HOSTS.has(hostOf(r.image_url)));
const hotlink = published.filter((r) => {
  const host = hostOf(r.image_url);
  return host && !host.includes("supabase.co") && !host.includes("wikimedia.org") && !host.includes("wikipedia.org");
});

const wikiWeak = published
  .filter((r) => /wikimedia\.org/i.test(r.image_url || ""))
  .map((r) => ({ ...overlapScore(r.name, r.image_url), slug: r.slug, name: r.name, country: r.country, image_url: r.image_url }))
  .filter((r) => r.score < 0.34)
  .sort((a, b) => a.score - b.score);

const storageWeak = published
  .filter((r) => /supabase\.co/i.test(r.image_url || ""))
  .map((r) => ({ ...overlapScore(r.name, r.image_url), slug: r.slug, name: r.name, country: r.country, image_url: r.image_url }))
  .filter((r) => r.score === 0 && /cookbook|Art_P|generic|placeholder|stock/i.test(r.image_url || ""));

const thin = ["Gabon", "Republic of the Congo", "Tanzania", "Uganda"];
const thinUnsplash = published.filter((r) => thin.includes(r.country) && /unsplash\.com/i.test(r.image_url || ""));

const report = {
  generatedAt: new Date().toISOString(),
  published: published.length,
  missingImage: published.filter((r) => !r.image_url).length,
  hosts: Object.entries(hosts)
    .sort((a, b) => b[1] - a[1])
    .map(([host, count]) => ({ host, count })),
  unsplashPublished: unsplash.length,
  unsplashShare: Number((unsplash.length / published.length).toFixed(3)),
  weakHostPublished: weakHost.length,
  hotlinkPublished: hotlink.length,
  duplicateImageGroups: duplicateGroups.length,
  duplicateRecipes: duplicateGroups.reduce((n, g) => n + g.count, 0),
  wikiLowFilenameOverlap: wikiWeak.length,
  cookbookStyleStorage: storageWeak.length,
  thinUnsplash: thinUnsplash.map((r) => ({ slug: r.slug, name: r.name, country: r.country, image_url: r.image_url })),
  hotlinks: hotlink.map((r) => ({ slug: r.slug, name: r.name, country: r.country, host: hostOf(r.image_url), image_url: r.image_url })),
  duplicates: duplicateGroups.slice(0, 40),
  unsplashReuseTop: duplicateGroups.filter((g) => String(g.key).startsWith("unsplash:")).slice(0, 25),
  wikiWeakSample: wikiWeak.slice(0, 40),
  unsplashSample: unsplash.slice(0, 40).map((r) => ({
    slug: r.slug,
    name: r.name,
    country: r.country,
    photo: unsplashId(r.image_url),
    image_url: r.image_url,
  })),
};

const outDir = resolve(root, "output");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "image-relevance-audit.json"), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      published: report.published,
      missingImage: report.missingImage,
      hosts: report.hosts.slice(0, 12),
      unsplashPublished: report.unsplashPublished,
      unsplashShare: report.unsplashShare,
      weakHostPublished: report.weakHostPublished,
      hotlinkPublished: report.hotlinkPublished,
      duplicateImageGroups: report.duplicateImageGroups,
      duplicateRecipes: report.duplicateRecipes,
      wikiLowFilenameOverlap: report.wikiLowFilenameOverlap,
      thinUnsplash: report.thinUnsplash.length,
      unsplashReuseTop: report.unsplashReuseTop.slice(0, 8).map((g) => ({
        key: g.key,
        count: g.count,
        recipes: g.recipes.map((r) => r.slug),
      })),
      hotlinkHosts: [...new Set(report.hotlinks.map((h) => h.host))],
    },
    null,
    2
  )
);
