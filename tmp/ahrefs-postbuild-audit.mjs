import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";
import { canonicalizeInternalHref } from "../src/lib/publicInternalHref.mjs";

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

const redirectMap = new Map(SOFT404_PATH_REDIRECTS);
function redirectOf(pathname) {
  if (redirectMap.has(pathname)) return redirectMap.get(pathname);
  const noSlash = pathname.replace(/\/$/, "") || "/";
  if (redirectMap.has(noSlash)) return redirectMap.get(noSlash);
  if (redirectMap.has(`${noSlash}/`)) return redirectMap.get(`${noSlash}/`);
  return null;
}

function shellExists(root, pathname) {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/") return existsSync(join(root, "index.html"));
  return existsSync(join(root, p, "index.html"));
}

const sitemapFiles = readdirSync("public").filter((n) => n.startsWith("sitemap") && n.endsWith(".xml") && n !== "sitemap.xml");
const locs = [];
for (const file of sitemapFiles) {
  const xml = readFileSync(join("public", file), "utf8");
  for (const m of xml.matchAll(/<loc>https:\/\/www\.ladhaquest\.com([^<]*)<\/loc>/g)) {
    locs.push(m[1] || "/");
  }
}

const missingPublic = [];
const missingDist = [];
const sitemapRedirects = [];
for (const path of locs) {
  if (redirectOf(path)) sitemapRedirects.push({ path, to: redirectOf(path) });
  if (!shellExists("public", path) && path !== "/") missingPublic.push(path);
  if (!shellExists("dist", path)) missingDist.push(path);
}

console.log("sitemap urls", locs.length);
console.log("sitemap redirects", sitemapRedirects.length, sitemapRedirects.slice(0, 20));
console.log("sitemap missing public shells", missingPublic.length, missingPublic.slice(0, 40));
console.log("sitemap missing dist shells", missingDist.length, missingDist.slice(0, 40));

const htmlFiles = walkHtml("public").filter((f) => {
  const rel = relative("public", f).replace(/\\/g, "/");
  return !rel.startsWith("dish/") && !rel.startsWith("story/");
});

const badHrefs = [];
const jsonLdAliases = [];
const inlinks = new Map();
const hrefRe = /href="([^"]+)"/g;
const jsonRe = /https:\/\/www\.ladhaquest\.com\/recipe\/([^"\\s]+)/g;

for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  const rel = relative("public", file).replace(/\\/g, "/");
  let m;
  while ((m = hrefRe.exec(html))) {
    let href = m[1];
    if (href.startsWith("https://www.ladhaquest.com")) href = href.slice("https://www.ladhaquest.com".length) || "/";
    if (!href.startsWith("/")) continue;
    const clean = href.split("#")[0];
    if (!inlinks.has(clean)) inlinks.set(clean, 0);
    inlinks.set(clean, inlinks.get(clean) + 1);
    const canon = canonicalizeInternalHref(clean);
    if (canon && canon !== clean && !clean.startsWith("/dish/") && !clean.startsWith("/story/")) {
      if (badHrefs.length < 40) badHrefs.push({ file: rel, href: clean, canon });
    }
  }
  while ((m = jsonRe.exec(html))) {
    const slug = decodeURIComponent(m[1]);
    const canon = canonicalRecipeSlug(slug);
    if (canon !== slug) jsonLdAliases.push({ file: rel, slug, canon });
  }
}

console.log("indexable hrefs that canonicalize away", badHrefs.length, badHrefs);
console.log("jsonld alias recipe urls", jsonLdAliases.length, jsonLdAliases.slice(0, 20));

const must = [
  "/",
  "/guides",
  "/collections",
  "/collections/ramadan-iftar",
  "/collections/cook-with-millet-fonio-sorghum",
  "/coverage",
  "/cooking-companion",
  "/academy/mise-en-place-african-kitchen",
  "/recipe/molokhia-bouillabaisse",
  "/recipe/ishink-niger",
  "/recipe/suya",
  "/recipe/koshari",
  "/about",
];
for (const p of must) {
  console.log(
    `shell ${p} public=${shellExists("public", p)} dist=${shellExists("dist", p)} inlinks=${inlinks.get(p) || 0}`
  );
}

const about = existsSync("public/about/index.html") ? readFileSync("public/about/index.html", "utf8") : "";
console.log("about email_off", about.includes("email_off"));
console.log("about email-protection", about.includes("email-protection"));
console.log("homepage jsonld suya-nigeria", readFileSync("dist/index.html", "utf8").includes("/recipe/suya-nigeria"));
console.log("homepage href suya", readFileSync("public/index.html", "utf8").includes('href="/recipe/suya"'));
console.log("egypt mina inlinks", [...inlinks.keys()].filter((h) => h.includes("egypt-mina")));
console.log("recipe-index?country", [...inlinks.keys()].filter((h) => h.includes("recipe-index?country=")).length);
console.log("robots deepseek", /User-agent:\s*DeepseekBot[\s\S]*?Disallow:\s*\//.test(readFileSync("public/robots.txt", "utf8")));
console.log("sitemap molokhia", readFileSync("public/sitemap-recipes.xml", "utf8").includes("/recipe/molokhia-bouillabaisse"));
