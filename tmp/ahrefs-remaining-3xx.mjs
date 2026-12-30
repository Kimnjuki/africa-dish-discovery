import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

function readCsv(path) {
  const buf = readFileSync(path);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString("utf16le");
  const utf8 = buf.toString("utf8");
  if (utf8.includes("\u0000")) return buf.toString("utf16le");
  return utf8;
}
function parseTsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === "\t") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  const header = rows.shift() || [];
  return rows.filter((r) => r.some((c) => c)).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] || ""])));
}

function walkHtml(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkHtml(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

function pathOf(url) {
  try {
    return new URL(url).pathname;
  } catch {
    return String(url);
  }
}

const downloads = "C:/Users/Administrator/Downloads";
const rows = [
  ...parseTsv(readCsv(join(downloads, "ladhaquest_19-dec-2026_3xx-redirect_2026-12-19_02-47-52.csv"))),
  ...parseTsv(readCsv(join(downloads, "ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-46-23.csv"))),
  ...parseTsv(readCsv(join(downloads, "ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-46-13.csv"))),
  ...parseTsv(readCsv(join(downloads, "ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-42-43.csv"))),
  ...parseTsv(readCsv(join(downloads, "ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-42-27.csv"))),
];
const targets = new Set(rows.map((r) => pathOf(r["Target URL"] || r.URL || r["Broken URL"] || r["Link URL"])).filter(Boolean));
const redirectMap = new Map(SOFT404_PATH_REDIRECTS);
const nginx = readFileSync("nginx.conf", "utf8");

function stillRedirects(pathname) {
  const decoded = decodeURIComponent(pathname);
  if (redirectMap.has(decoded) && redirectMap.get(decoded) !== decoded && redirectMap.get(decoded) !== `${decoded}`) {
    const to = redirectMap.get(decoded);
    if (to !== decoded && to !== decoded.replace(/\/$/, "")) return to;
  }
  if (decoded.startsWith("/recipe/")) {
    const slug = decoded.slice(8).replace(/\/$/, "");
    const canon = canonicalRecipeSlug(slug);
    if (canon !== slug) return `/recipe/${canon}`;
    if (!existsSync(join("public/recipe", slug, "index.html"))) return "missing-shell";
  }
  if (nginx.includes(`    ${decoded}    `) && !decoded.endsWith("/")) {
    const m = nginx.match(new RegExp(`    ${decoded.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}    (\\S+);`));
    if (m && m[1] !== decoded) return m[1];
  }
  return null;
}

const inlinks = new Map();
for (const file of walkHtml("public")) {
  const rel = relative("public", file).replace(/\\/g, "/");
  if (rel.startsWith("dish/") || rel.startsWith("story/")) continue;
  const html = readFileSync(file, "utf8");
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    let href = m[1];
    if (href.startsWith("https://www.ladhaquest.com")) href = href.slice("https://www.ladhaquest.com".length) || "/";
    if (!href.startsWith("/")) continue;
    const clean = href.split("#")[0].split("?")[0];
    if (!inlinks.has(clean)) inlinks.set(clean, []);
    inlinks.get(clean).push(rel);
  }
}

const remaining = [];
for (const p of targets) {
  const redir = stillRedirects(p);
  const links = inlinks.get(p) || inlinks.get(decodeURIComponent(p)) || [];
  if (redir && links.length) remaining.push({ p, redir, links: links.slice(0, 5), count: links.length });
}
console.log("ahrefs 3xx/broken targets", targets.size);
console.log("still redirecting AND still linked from indexable HTML", remaining.length);
console.log(remaining.slice(0, 40));
