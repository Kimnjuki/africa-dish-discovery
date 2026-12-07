/**
 * Mirror /dish/{slug} → /recipe/{slug} map entries as /story/{slug} → /recipe/{slug}
 * so crawlers get a single 301 (server-level map) instead of a broken rewrite-last 200.
 *
 * node scripts/sync-story-recipe-nginx.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginxPath = resolve(root, "nginx.conf");
if (!existsSync(nginxPath)) {
  console.error("nginx.conf missing");
  process.exit(1);
}

const start = "# BEGIN_AUTO_DISH_RECIPE_REDIRECTS";
const end = "# END_AUTO_DISH_RECIPE_REDIRECTS";
let conf = readFileSync(nginxPath, "utf8");
const i = conf.indexOf(start);
const j = conf.indexOf(end);
if (i < 0 || j < i) {
  console.error("dish redirect markers missing");
  process.exit(1);
}

const block = conf.slice(i, j);
const pairs = [...block.matchAll(/^\s+(\/dish\/[^\s]+)\s+(\/recipe\/[^\s;]+);/gm)].map(
  (m) => [m[1], m[2]]
);

const byKey = new Map();
for (const [dishPath, recipePath] of pairs) {
  byKey.set(dishPath, recipePath);
  byKey.set(dishPath.replace(/^\/dish\//, "/story/"), recipePath);
}

const lines = [...byKey.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([from, to]) => `    ${from}    ${to};`)
  .join("\n");

const newBlock = `${start}
# Use decoded $uri (not $request_uri) so UTF-8 dish/story slugs match map keys.
# /story/{slug} mirrors /dish/{slug} → one-hop 301 to /recipe/* (GSC redirect chains).
map $uri $lq_dish_path {
    ~^(?<path>.+)/$  $path;
    default          $uri;
}
map $lq_dish_path $lq_dish_recipe_redirect {
    default "";
${lines}
}
`;

conf = conf.slice(0, i) + newBlock + conf.slice(j);
writeFileSync(nginxPath, conf);
console.log(`Wrote ${pairs.length} dish + ${pairs.length} story → recipe redirects (${byKey.size} keys)`);
