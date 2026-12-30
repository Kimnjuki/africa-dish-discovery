import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

function attr(html, re) {
  const m = html.match(re);
  return m ? m[1] : "";
}

const untracked = execSync(
  "git ls-files --others --exclude-standard -- public/recipe public/dish public/story",
  { encoding: "utf8" }
)
  .split(/\r?\n/)
  .filter(Boolean);

const dishChanged = [];
const trackedDish = execSync("git ls-files -- public/dish", { encoding: "utf8" })
  .split(/\r?\n/)
  .filter(Boolean);

const headCanonical = new Map();
const grep = execSync('git grep -n "rel=\\"canonical\\"" HEAD -- public/dish', {
  encoding: "utf8",
  maxBuffer: 20 * 1024 * 1024,
});
for (const line of grep.split(/\r?\n/)) {
  const m = line.match(/^HEAD:(.*?):\d+:.*rel="canonical" href="([^"]+)"/);
  if (m) headCanonical.set(m[1].replace(/\\/g, "/"), m[2]);
}

for (const file of trackedDish) {
  if (!existsSync(file)) continue;
  const now = attr(readFileSync(file, "utf8"), /rel="canonical" href="([^"]+)"/i);
  const head = headCanonical.get(file.replace(/\\/g, "/")) || "";
  if (head && now && head !== now) dishChanged.push(file);
}

const missingSchema = [];
for (const file of untracked.filter((f) => f.startsWith("public/recipe/") && f.endsWith("index.html"))) {
  const html = readFileSync(file, "utf8");
  if (!html.includes('"@type":"Recipe"') && !html.includes('"@type": "Recipe"')) {
    missingSchema.push(file);
  }
  if (!/"image"\s*:/.test(html)) missingSchema.push(`${file} missing image`);
  if (/Palava Sauce Recipe/.test(html) && !file.includes("palava-sauce-liberia")) {
    missingSchema.push(`${file} palava leak`);
  }
}

const paths = [
  "nginx.conf",
  "Dockerfile",
  "src/lib/soft404PathRedirects.mjs",
  "src/lib/recipeSlugAliases.mjs",
  "src/lib/recipeSeoOverrides.mjs",
  "scripts/generate-sitemaps.mjs",
  "scripts/repair-recipe-schema-redirects.mjs",
  "scripts/finish-recipe-schema-redirects.mjs",
  "scripts/cleanup-schema-redirects.mjs",
  "public/sitemap-recipes.xml",
  ...untracked,
  ...dishChanged,
];

writeFileSync("tmp/schema-commit-paths.txt", `${[...new Set(paths)].join("\n")}\n`);
console.log(
  JSON.stringify(
    {
      untracked: untracked.length,
      dishCanonicalChanged: dishChanged.length,
      missingSchema,
      total: new Set(paths).size,
      sampleDishChanged: dishChanged.slice(0, 12),
    },
    null,
    2
  )
);
