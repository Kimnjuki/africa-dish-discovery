/**
 * Keep a single bunny-chow canonical across sitemap + country prerender.
 *   node scripts/fix-bunny-chow-canonical.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const losers = [
  "bunny-chow-durban-original",
  "bunny-chow-durban-curry-bread",
  "bunny-chow-durban-south-africa",
  "bunny-chow-south-africa",
];

const sitemapPath = resolve(root, "public/sitemap-recipes.xml");
let xml = readFileSync(sitemapPath, "utf8");
const before = xml.length;
for (const slug of losers) {
  const re = new RegExp(
    `\\s*<url>\\s*<loc>https://www\\.ladhaquest\\.com/recipe/${slug}</loc>[\\s\\S]*?</url>`,
    "g"
  );
  xml = xml.replace(re, "");
}
writeFileSync(sitemapPath, xml);
console.log(`sitemap ${before} -> ${xml.length}`);

const countryPath = resolve(root, "public/country/south-africa/index.html");
let html = readFileSync(countryPath, "utf8");
for (const slug of losers) {
  html = html.split(`/recipe/${slug}`).join("/recipe/bunny-chow");
}
writeFileSync(countryPath, html);
console.log("country/south-africa links collapsed to /recipe/bunny-chow");
