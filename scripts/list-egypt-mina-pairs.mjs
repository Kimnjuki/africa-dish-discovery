import { readFileSync } from "node:fs";

const xml = readFileSync("public/sitemap-recipes.xml", "utf8");
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
  m[1].replace("https://www.ladhaquest.com/recipe/", "")
);
const set = new Set(locs);
const pairs = [];
for (const s of locs) {
  if (s.endsWith("-egypt-mina")) {
    const base = s.slice(0, -"-egypt-mina".length);
    if (set.has(base)) pairs.push([base, s]);
  }
}
console.log(JSON.stringify({ count: pairs.length, pairs }, null, 2));
