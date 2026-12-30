/** Shared sitemap rules: one entry per URL, ledger dates, and only URLs that answer 200 and may be indexed. */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isoDay } from "../src/lib/contentDates.mjs";
import { readLedger } from "./lib-content-dates.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SITE = "https://www.ladhaquest.com";

export const pathOf = (loc) => String(loc).replace(SITE, "") || "/";

/** Paths nginx redirects, removes or marks noindex. */
export function nginxExclusions(conf) {
  const out = new Map();
  for (const m of conf.matchAll(/^\s+(\/\S+?)\s+(?:\/|https:)\S*?;/gm)) out.set(m[1], "redirect");
  for (const m of conf.matchAll(/^\s+(\/\S+?)\s+1;/gm)) out.set(m[1], "gone");
  for (const m of conf.matchAll(/^\s+(\/\S+?)\s+"noindex[^"]*";/gm)) out.set(m[1], "noindex");
  return out;
}

/** Returns a test for paths that robots.txt disallows for Google, Bing or every crawler. */
export function robotsBlocker(robots) {
  const groups = [];
  let group = null;
  let inRules = false;
  for (const raw of robots.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, "").trim().match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === "user-agent") {
      if (!group || inRules) groups.push((group = { agents: [], rules: [] }));
      inRules = false;
      group.agents.push(value.toLowerCase());
    } else if (group && (field === "allow" || field === "disallow")) {
      inRules = true;
      if (!value) continue;
      const body = value.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
      group.rules.push({ allow: field === "allow", length: value.length, re: new RegExp("^" + body) });
    }
  }
  const perAgent = ["*", "googlebot", "bingbot"].map((a) => groups.filter((g) => g.agents.includes(a)).flatMap((g) => g.rules));
  return (path) =>
    perAgent.some((rules) => {
      const hit = rules.filter((r) => r.re.test(path)).sort((a, b) => b.length - a.length || Number(b.allow) - Number(a.allow))[0];
      return Boolean(hit && !hit.allow);
    });
}

/** Why a path may not be in a sitemap, or "". With `shells`, the prerendered page must exist and be indexable. */
export function sitemapFilter({ shells = false } = {}) {
  const read = (f) => (existsSync(resolve(root, f)) ? readFileSync(resolve(root, f), "utf8") : "");
  const excluded = nginxExclusions(read("nginx.conf"));
  const blocked = robotsBlocker(read("public/robots.txt"));
  return (path) => {
    if (excluded.has(path)) return excluded.get(path);
    if (blocked(path)) return "robots";
    if (!shells) return "";
    const file = join(root, "public", path, "index.html");
    if (!existsSync(file)) return "no_page";
    const html = readFileSync(file, "utf8");
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) return "noindex";
    if (/http-equiv="refresh"/i.test(html)) return "redirect";
    return "";
  };
}

const withLastmod = (block, day) => {
  if (!day) return block;
  return /<lastmod>/.test(block)
    ? block.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${day}</lastmod>`)
    : block.replace("</loc>", `</loc>\n    <lastmod>${day}</lastmod>`);
};

/** Cleans the written sitemaps in place. */
export function reconcileSitemaps({ shells = false, dirs = ["public"] } = {}) {
  const ledger = readLedger();
  const reject = sitemapFilter({ shells });
  const publicDir = resolve(root, "public");
  const seen = new Set();
  const dropped = [];
  const counts = {};
  const newest = {};
  const save = (name, body) => {
    for (const d of dirs) if (existsSync(resolve(root, d))) writeFileSync(resolve(root, d, name), body);
  };
  for (const name of readdirSync(publicDir).filter((f) => /^sitemap-.*\.xml$/.test(f)).sort()) {
    const xml = readFileSync(join(publicDir, name), "utf8");
    counts[name] = 0;
    const next = xml.replace(/[ \t]*<url>[\s\S]*?<\/url>\r?\n?/g, (block) => {
      const path = pathOf(block.match(/<loc>(.*?)<\/loc>/)?.[1] || "");
      const why = seen.has(path) ? "duplicate" : reject(path);
      if (why) {
        dropped.push(`${why} ${path}`);
        return "";
      }
      seen.add(path);
      counts[name]++;
      const out = withLastmod(block, isoDay(ledger[path]?.dateModified));
      const day = out.match(/<lastmod>([^<]*)<\/lastmod>/)?.[1] || "";
      if (day > (newest[name] || "")) newest[name] = day;
      return out;
    });
    save(name, next);
  }
  const indexFile = join(publicDir, "sitemap.xml");
  if (existsSync(indexFile)) {
    save("sitemap.xml", readFileSync(indexFile, "utf8").replace(/<sitemap>[\s\S]*?<\/sitemap>/g, (block) => {
      const name = block.match(/\/(sitemap-[^<]+\.xml)</)?.[1];
      return withLastmod(block, newest[name]);
    }));
  }
  const manifestFile = join(publicDir, "sitemap-manifest.json");
  if (existsSync(manifestFile)) {
    const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
    manifest.counts = {
      ...manifest.counts,
      pages: counts["sitemap-pages.xml"] || 0,
      recipes: counts["sitemap-recipes.xml"] || 0,
      countries: counts["sitemap-countries.xml"] || 0,
      blog: counts["sitemap-blog.xml"] || 0,
      totalUrls: seen.size,
    };
    save("sitemap-manifest.json", JSON.stringify(manifest, null, 2));
  }
  return { total: seen.size, dropped };
}
