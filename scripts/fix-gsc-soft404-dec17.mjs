/**
 * Soft 404 Dec 17 cleanup: sitemap losers, prerender stubs, nginx dish maps.
 *   node scripts/fix-gsc-soft404-dec17.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const stub = (toPath, label) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="https://www.ladhaquest.com${toPath}" />
  <meta http-equiv="refresh" content="0;url=${toPath}" />
  <title>Redirecting…</title>
  <script>location.replace("${toPath}");</script>
</head>
<body>
  <p>Moved. <a href="${toPath}">Continue to ${label}</a>.</p>
</body>
</html>
`;

const stubs = [
  ["/public/dish/piri-piri-chicken-maputo-mozambique", "/recipe/piri-piri-chicken-mozambique", "Piri-piri chicken"],
  ["/public/dish/piri-piri-chicken-maputo", "/recipe/piri-piri-chicken-mozambique", "Piri-piri chicken"],
  ["/public/recipe/piri-piri-chicken-maputo", "/recipe/piri-piri-chicken-mozambique", "Piri-piri chicken"],
  ["/public/dish/ugandan-rolex-uganda", "/recipe/rolex-uganda", "Rolex"],
  ["/public/dish/ugandan-rolex", "/recipe/rolex-uganda", "Rolex"],
  ["/public/recipe/ugandan-rolex", "/recipe/rolex-uganda", "Rolex"],
  ["/public/dish/boule-et-sauce-gombo-chad", "/recipe/boule-sauce-gombo-chad", "Boule et sauce gombo"],
  ["/public/dish/fufu-and-egusi-soup-nigeria", "/recipe/fufu-and-egusi-soup", "Fufu and egusi"],
  ["/public/dish/nama-ya-podi-botswana", "/recipe/nama-ya-podi-botswana", "Nama ya podi"],
  ["/public/dish/tiguadege-na-mali", "/recipe/tiguadege-na-mali", "Tiguadege na"],
  ["/public/dish/plantain-porridge-nigeria", "/recipe/plantain-porridge-nigeria", "Plantain porridge"],
  ["/public/dish/couscous-morocco", "/recipe/couscous-morocco", "Couscous"],
  ["/public/dish/poulet-yassa-gambia-style-gambia", "/recipe/poulet-yassa-gambia-style-gambia", "Poulet yassa"],
];

for (const [dir, to, label] of stubs) {
  const abs = resolve(root, dir.slice(1));
  mkdirSync(abs, { recursive: true });
  writeFileSync(resolve(abs, "index.html"), stub(to, label));
}
console.log(`wrote ${stubs.length} prerender stubs`);

// Sitemap: drop losers; ensure mozambique winner present
const sitemapPath = resolve(root, "public/sitemap-recipes.xml");
let xml = readFileSync(sitemapPath, "utf8");
const drop = [
  "piri-piri-chicken-maputo",
  "piri-piri-chicken-maputo-mozambique",
  "ugandan-rolex",
  "ugandan-rolex-uganda",
  "boule-et-sauce-gombo-chad",
  "fufu-and-egusi-soup-nigeria",
];
const before = xml.length;
for (const slug of drop) {
  xml = xml.replace(
    new RegExp(
      `\\s*<url>\\s*<loc>https://www\\.ladhaquest\\.com/recipe/${slug}</loc>[\\s\\S]*?</url>`,
      "g"
    ),
    ""
  );
}
if (!xml.includes("/recipe/piri-piri-chicken-mozambique</loc>")) {
  const insert = `
  <url>
    <loc>https://www.ladhaquest.com/recipe/piri-piri-chicken-mozambique</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
  xml = xml.replace("</urlset>", `${insert}\n</urlset>`);
  console.log("inserted piri-piri-chicken-mozambique into sitemap");
}
writeFileSync(sitemapPath, xml);
console.log(`sitemap ${before} -> ${xml.length}`);

// Patch nginx dish/story auto maps that still point at losers
const nginxPath = resolve(root, "nginx.conf");
let conf = readFileSync(nginxPath, "utf8");
const reps = [
  [
    "/dish/piri-piri-chicken-maputo    /recipe/piri-piri-chicken-maputo;",
    "/dish/piri-piri-chicken-maputo    /recipe/piri-piri-chicken-mozambique;",
  ],
  [
    "/dish/piri-piri-chicken-maputo-mozambique    /recipe/piri-piri-chicken-maputo;",
    "/dish/piri-piri-chicken-maputo-mozambique    /recipe/piri-piri-chicken-mozambique;",
  ],
  [
    "/story/piri-piri-chicken-maputo    /recipe/piri-piri-chicken-maputo;",
    "/story/piri-piri-chicken-maputo    /recipe/piri-piri-chicken-mozambique;",
  ],
  [
    "/story/piri-piri-chicken-maputo-mozambique    /recipe/piri-piri-chicken-maputo;",
    "/story/piri-piri-chicken-maputo-mozambique    /recipe/piri-piri-chicken-mozambique;",
  ],
  [
    "/dish/ugandan-rolex    /recipe/ugandan-rolex;",
    "/dish/ugandan-rolex    /recipe/rolex-uganda;",
  ],
  [
    "/dish/ugandan-rolex-uganda    /recipe/ugandan-rolex;",
    "/dish/ugandan-rolex-uganda    /recipe/rolex-uganda;",
  ],
  [
    "/story/ugandan-rolex    /recipe/ugandan-rolex;",
    "/story/ugandan-rolex    /recipe/rolex-uganda;",
  ],
  [
    "/story/ugandan-rolex-uganda    /recipe/ugandan-rolex;",
    "/story/ugandan-rolex-uganda    /recipe/rolex-uganda;",
  ],
];
let n = 0;
for (const [a, b] of reps) {
  if (conf.includes(a)) {
    conf = conf.split(a).join(b);
    n++;
  }
}
writeFileSync(nginxPath, conf);
console.log(`nginx dish/story patches ${n}`);
