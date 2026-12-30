import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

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

const downloads = "C:/Users/Administrator/Downloads";
const csv = (name) => parseTsv(readCsv(join(downloads, name)));

const notFound = [
  ...csv("ladhaquest_19-dec-2026_404-page_2026-12-19_02-43-27.csv"),
  ...csv("ladhaquest_19-dec-2026_404-page_2026-12-19_02-43-18.csv"),
];
const sitemap4xx = csv("ladhaquest_19-dec-2026_4xx-page-in-sitemap_2026-12-19_02-48-26.csv");
const orphans = csv("ladhaquest_19-dec-2026_orphan-page-(has-no-in_2026-12-19_02-45-44.csv");
const links3xx = [
  ...csv("ladhaquest_19-dec-2026_3xx-redirect_2026-12-19_02-47-52.csv"),
  ...csv("ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-46-23.csv"),
  ...csv("ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-46-13.csv"),
  ...csv("ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-42-43.csv"),
  ...csv("ladhaquest_19-dec-2026_page-has-links-to-brok_2026-12-19_02-42-27.csv"),
];
const organic3xx = csv("ladhaquest_19-dec-2026_3xx-page-receives-orga_2026-12-19_02-48-52.csv");
const ai = [
  ...csv("ladhaquest_19-dec-2026_inconsistent-ai-traini_2026-12-19_02-44-58.csv"),
  ...csv("ladhaquest_19-dec-2026_inconsistent-ai-traini_2026-12-19_02-43-52.csv"),
];

function pathOf(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return String(url);
  }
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

const htmlFiles = walkHtml("public");
const inlinks = new Map();
const hrefRe = /href="([^"]+)"/g;
for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  let m;
  while ((m = hrefRe.exec(html))) {
    let href = m[1];
    if (href.startsWith("https://www.ladhaquest.com")) href = href.slice("https://www.ladhaquest.com".length) || "/";
    if (!href.startsWith("/")) continue;
    const clean = href.split("#")[0];
    if (!inlinks.has(clean)) inlinks.set(clean, new Set());
    inlinks.get(clean).add(relative("public", file).replace(/\\/g, "/"));
  }
}

function shellExists(pathname) {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/") return existsSync("public/index.html");
  return existsSync(join("public", p, "index.html")) || existsSync(join("public", `${p}.html`));
}

const redirectMap = new Map(SOFT404_PATH_REDIRECTS);
function redirectOf(pathname) {
  if (redirectMap.has(pathname)) return redirectMap.get(pathname);
  const noSlash = pathname.replace(/\/$/, "") || "/";
  if (redirectMap.has(noSlash)) return redirectMap.get(noSlash);
  if (redirectMap.has(`${noSlash}/`)) return redirectMap.get(`${noSlash}/`);
  return null;
}

const unique404 = [...new Set(notFound.map((r) => pathOf(r.URL || r["Target URL"])).filter(Boolean))];
console.log("404 unique", unique404.length);
for (const p of unique404) {
  const redir = redirectOf(p);
  const shell = shellExists(p);
  const linked = (inlinks.get(p) || inlinks.get(p.replace(/\/$/, "")) || new Set()).size;
  console.log(`404 ${p} shell=${shell} redirect=${redir || "-"} inlinks=${linked}`);
}

const uniqueSitemap4xx = [...new Set(sitemap4xx.map((r) => pathOf(r.URL)))];
const sitemapFiles = readdirSync("public").filter((n) => n.startsWith("sitemap") && n.endsWith(".xml"));
const sitemapText = sitemapFiles.map((n) => readFileSync(join("public", n), "utf8")).join("\n");
console.log("sitemap 4xx unique", uniqueSitemap4xx);
for (const p of uniqueSitemap4xx) {
  console.log(`sitemap has ${p}:`, sitemapText.includes(`https://www.ladhaquest.com${p}`), "shell", shellExists(p));
}

const uniqueOrganic = [...new Set(organic3xx.map((r) => pathOf(r.URL || r["URL"])))];
console.log("organic 3xx unique", uniqueOrganic.length);
for (const p of uniqueOrganic.slice(0, 40)) {
  console.log(`organic ${p} redirect=${redirectOf(p) || "-"} sitemap=${sitemapText.includes(`https://www.ladhaquest.com${p}`)} inlinks=${(inlinks.get(p) || new Set()).size}`);
}

const targets3 = new Set();
for (const r of links3xx) {
  const t = r["Target URL"] || r.URL || r["Broken URL"] || r["Link URL"];
  if (t) targets3.add(pathOf(t));
}
console.log("3xx/broken target unique", targets3.size);
let stillLinked3 = 0;
const stillLinked3Samples = [];
for (const p of targets3) {
  const count = (inlinks.get(p) || inlinks.get(decodeURIComponent(p)) || new Set()).size;
  if (count) {
    stillLinked3++;
    if (stillLinked3Samples.length < 25) stillLinked3Samples.push({ p, count, redirect: redirectOf(p) });
  }
}
console.log("still internally linked 3xx/broken targets", stillLinked3);
console.log(stillLinked3Samples);

const uniqueOrphans = [...new Set(orphans.map((r) => pathOf(r.URL)))];
const orphanNoInlink = [];
for (const p of uniqueOrphans) {
  const count = (inlinks.get(p) || inlinks.get(p.replace(/\/$/, "")) || new Set()).size;
  if (!count) orphanNoInlink.push(p);
}
console.log("orphans", uniqueOrphans.length, "still no inlinks", orphanNoInlink.length);
console.log(orphanNoInlink.slice(0, 40));

const robots = readFileSync("public/robots.txt", "utf8");
console.log("robots Deepseek", /User-agent:\s*DeepseekBot[\s\S]*?Disallow:\s*\//.test(robots));
console.log("robots xAI", /User-agent:\s*xAI-Bot[\s\S]*?Disallow:\s*\//.test(robots));
console.log("ai rows", ai.length, "sample", ai[0]);

const queryLinks = [...inlinks.keys()].filter((h) => h.includes("recipe-index?country="));
console.log("recipe-index?country links", queryLinks.length);
const emailLinks = [...inlinks.keys()].filter((h) => h.includes("cdn-cgi/l/email-protection") || h.includes("email-protection"));
console.log("email-protection links", emailLinks.length);
const minaLinks = [...inlinks.keys()].filter((h) => h.includes("egypt-mina"));
console.log("egypt-mina links", minaLinks);
console.log("guides hub shell", existsSync("public/guides/index.html"));
console.log("sitemap /guides", sitemapText.includes("https://www.ladhaquest.com/guides</loc>") || sitemapText.includes("https://www.ladhaquest.com/guides\n"));
console.log("/guides inlinks", (inlinks.get("/guides") || new Set()).size);
console.log("/guides/nyama-choma-vs-suya inlinks", (inlinks.get("/guides/nyama-choma-vs-suya") || new Set()).size);
console.log("/collections inlinks", (inlinks.get("/collections") || new Set()).size);
console.log("/fuel-saving-cooking inlinks", (inlinks.get("/fuel-saving-cooking") || new Set()).size);
console.log("/tanzanian-recipes inlinks", (inlinks.get("/tanzanian-recipes") || new Set()).size);
console.log("/zambian-recipes inlinks", (inlinks.get("/zambian-recipes") || new Set()).size);
