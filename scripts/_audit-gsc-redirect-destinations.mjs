/**
 * Audit GSC "Page with redirect" URLs → final destination → sitemap coverage.
 * Usage: node scripts/_audit-gsc-redirect-destinations.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const listPath = resolve(root, "output/gsc-redirect-urls.txt");
const urls = readFileSync(listPath, "utf8")
  .split(/\n/)
  .map((s) => s.trim())
  .filter(Boolean);

const ORIGIN = "https://www.ladhaquest.com";

async function fetchSitemapLocs() {
  const files = [
    "sitemap-recipes.xml",
    "sitemap-pages.xml",
    "sitemap-countries.xml",
    "sitemap-dishes.xml",
  ];
  const locs = new Set();
  for (const f of files) {
    const res = await fetch(`${ORIGIN}/${f}`);
    if (!res.ok) {
      console.warn(`sitemap miss ${f}: ${res.status}`);
      continue;
    }
    const xml = await res.text();
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      locs.add(m[1].replace(/\/$/, ""));
    }
  }
  return locs;
}

function resolveRelative(base, location) {
  if (!location) return null;
  try {
    return new URL(location, base).href;
  } catch {
    return null;
  }
}

async function follow(url, max = 8) {
  const chain = [];
  let current = url;
  for (let i = 0; i < max; i++) {
    const res = await fetch(current, { redirect: "manual", method: "HEAD" });
    const status = res.status;
    const loc = res.headers.get("location");
    chain.push({ url: current, status, location: loc });
    if (status >= 300 && status < 400 && loc) {
      current = resolveRelative(current, loc);
      continue;
    }
    // Some hosts reject HEAD — retry GET once for final
    if (status === 405 || status === 403) {
      const g = await fetch(current, { redirect: "manual", method: "GET" });
      chain[chain.length - 1] = {
        url: current,
        status: g.status,
        location: g.headers.get("location"),
      };
      if (g.status >= 300 && g.status < 400 && g.headers.get("location")) {
        current = resolveRelative(current, g.headers.get("location"));
        continue;
      }
    }
    break;
  }
  return chain;
}

function canonPath(href) {
  try {
    const u = new URL(href);
    return `${u.origin}${u.pathname.replace(/\/$/, "") || ""}`;
  } catch {
    return href;
  }
}

function nginxDishMap() {
  const conf = readFileSync(resolve(root, "nginx.conf"), "utf8");
  const map = new Map();
  const re = /^\s+(\/dish\/[^\s]+)\s+(\/recipe\/[^\s;]+);/gm;
  let m;
  while ((m = re.exec(conf))) map.set(m[1], m[2]);
  return map;
}

const sitemap = await fetchSitemapLocs();
const dishMap = nginxDishMap();

const results = [];
const concurrency = 8;
let i = 0;

async function worker() {
  while (i < urls.length) {
    const idx = i++;
    const url = urls[idx];
    try {
      const chain = await follow(url);
      const final = chain[chain.length - 1];
      const finalCanon = canonPath(final.url);
      const inSitemap = sitemap.has(finalCanon);
      const pathOnly = new URL(
        url.replace(/^http:\/\//, "https://").replace("://ladhaquest.com", "://www.ladhaquest.com")
      ).pathname.replace(/\/$/, "");
      const dishExpected = pathOnly.startsWith("/dish/")
        ? dishMap.get(pathOnly) || null
        : null;
      results[idx] = {
        source: url,
        hops: chain.length,
        statuses: chain.map((c) => c.status).join("→"),
        final: finalCanon,
        finalStatus: final.status,
        inSitemap,
        dishMapTarget: dishExpected
          ? `${ORIGIN}${dishExpected}`
          : null,
        dishMapOk: dishExpected
          ? finalCanon === `${ORIGIN}${dishExpected}` ||
            finalCanon.startsWith(`${ORIGIN}/recipe/`)
          : null,
        ok: final.status === 200 && (pathOnly.startsWith("/contact") || pathOnly.startsWith("/country/") || inSitemap || finalCanon.endsWith("/countries") || finalCanon.endsWith("/contact")),
      };
    } catch (e) {
      results[idx] = {
        source: url,
        error: String(e.message || e),
        ok: false,
      };
    }
    if ((idx + 1) % 20 === 0) process.stderr.write(`…${idx + 1}/${urls.length}\n`);
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));

const failed = results.filter((r) => !r.ok);
const missingSitemap = results.filter(
  (r) => r.finalStatus === 200 && r.final?.includes("/recipe/") && !r.inSitemap
);
const noDishMap = results.filter((r) => {
  try {
    const p = new URL(r.source.replace(/^http/, "https").replace("://ladhaquest.com", "://www.ladhaquest.com")).pathname.replace(/\/$/, "");
    return p.startsWith("/dish/") && !r.dishMapTarget;
  } catch {
    return false;
  }
});
const badFinal = results.filter((r) => r.finalStatus && r.finalStatus !== 200);

const report = {
  total: urls.length,
  ok: results.filter((r) => r.ok).length,
  failed: failed.length,
  missingSitemap: missingSitemap.map((r) => ({
    source: r.source,
    final: r.final,
  })),
  noDishMapInNginx: noDishMap.map((r) => r.source),
  badFinalStatus: badFinal.map((r) => ({
    source: r.source,
    final: r.final,
    status: r.finalStatus,
    statuses: r.statuses,
  })),
  sampleOk: results.filter((r) => r.ok).slice(0, 5),
};

writeFileSync(
  resolve(root, "output/gsc-redirect-destination-audit.json"),
  JSON.stringify({ report, results }, null, 2)
);

console.log(JSON.stringify(report, null, 2));
console.log("\nWrote output/gsc-redirect-destination-audit.json");
