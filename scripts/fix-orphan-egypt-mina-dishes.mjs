/**
 * Orphan *-egypt-mina dish shells that 301 to missing /recipe/* losers become Soft 404.
 * Point them at /country/egypt (soft404 map + HTML), then rebuild nginx.
 *
 *   node scripts/fix-orphan-egypt-mina-dishes.mjs
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dishRoot = resolve(root, "public/dish");
const recipeRoot = resolve(root, "public/recipe");
const soft404Path = resolve(root, "src/lib/soft404PathRedirects.mjs");

function countryRedirectHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="https://www.ladhaquest.com/country/egypt" />
  <meta http-equiv="refresh" content="0;url=/country/egypt" />
  <title>Redirecting…</title>
  <script>location.replace("/country/egypt");</script>
</head>
<body>
  <p>This page has moved. <a href="/country/egypt">Browse Egyptian recipes</a>.</p>
</body>
</html>
`;
}

const orphans = [];
for (const d of readdirSync(dishRoot, { withFileTypes: true }).filter((x) => x.isDirectory())) {
  if (!d.name.endsWith("-egypt-mina")) continue;
  const html = readFileSync(resolve(dishRoot, d.name, "index.html"), "utf8");
  const m = html.match(/\/recipe\/([^"'>\s]+)/);
  const target = m ? decodeURIComponent(m[1]) : d.name;
  if (existsSync(resolve(recipeRoot, target, "index.html"))) continue;
  orphans.push(d.name);
  writeFileSync(resolve(dishRoot, d.name, "index.html"), countryRedirectHtml());
}

console.log(`Orphan egypt-mina dishes → /country/egypt: ${orphans.length}`);
if (!orphans.length) process.exit(0);

let src = readFileSync(soft404Path, "utf8");
const existing = new Set(
  [...src.matchAll(/\["(\/dish\/[^"]+)"/g)].map((m) => m[1])
);

const lines = [];
for (const slug of orphans) {
  const dish = `/dish/${slug}`;
  const story = `/story/${slug}`;
  if (!existing.has(dish)) lines.push(`  ["${dish}", "/country/egypt"],`);
  if (!src.includes(`["${story}"`)) lines.push(`  ["${story}", "/country/egypt"],`);
}

if (lines.length) {
  const insert = `\n  // Orphan egypt-mina dish shells with no cookable recipe shell\n${lines.join("\n")}\n`;
  src = src.replace(
    /\n\];\r?\n\r?\n\/\*\*\r?\n \* Paths that should hard-404/,
    `${insert}];\n\n/**\n * Paths that should hard-404`
  );
  writeFileSync(soft404Path, src);
}

const r = spawnSync(process.execPath, ["scripts/write-soft404-nginx.mjs"], {
  cwd: root,
  stdio: "inherit",
});
process.exit(r.status ?? 1);
