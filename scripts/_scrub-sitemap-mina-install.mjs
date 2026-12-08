/** One-shot scrub: drop *-egypt-mina recipe locs and /install from committed sitemaps. */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://www.ladhaquest.com";

const recipesPath = resolve(root, "public/sitemap-recipes.xml");
if (existsSync(recipesPath)) {
  let xml = readFileSync(recipesPath, "utf8");
  const before = xml.length;
  const locs = [...xml.matchAll(/<loc>https:\/\/www\.ladhaquest\.com\/recipe\/([^<]+)<\/loc>/g)].map(
    (m) => m[1]
  );
  let removed = 0;
  for (const slug of locs) {
    if (!slug.endsWith("-egypt-mina")) continue;
    const re = new RegExp(
      `\\s*<url>\\s*<loc>${site.replace(/\./g, "\\.")}/recipe/${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>[\\s\\S]*?</url>`,
      "g"
    );
    const next = xml.replace(re, "");
    if (next !== xml) {
      removed += 1;
      xml = next;
    }
  }
  writeFileSync(recipesPath, xml);
  console.log(`sitemap-recipes: removed ${removed} *-egypt-mina URLs (${before} → ${xml.length} bytes)`);
}

const pagesPath = resolve(root, "public/sitemap-pages.xml");
if (existsSync(pagesPath)) {
  let xml = readFileSync(pagesPath, "utf8");
  const before = xml.length;
  xml = xml.replace(
    /\s*<url>\s*<loc>https:\/\/www\.ladhaquest\.com\/install<\/loc>[\s\S]*?<\/url>/g,
    ""
  );
  writeFileSync(pagesPath, xml);
  console.log(
    `sitemap-pages: install scrub (${before} → ${xml.length} bytes); still has /install: ${xml.includes("/install")}`
  );
}
