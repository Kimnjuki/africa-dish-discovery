/**
 * Inject GSC soft-404 redirect + hard-404 maps into nginx.conf.
 * node scripts/write-soft404-nginx.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SOFT404_PATH_REDIRECTS,
  SOFT404_HARD_NOT_FOUND,
} from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginxPath = resolve(root, "nginx.conf");
if (!existsSync(nginxPath)) {
  console.error("nginx.conf missing");
  process.exit(1);
}

const start = "# BEGIN_SOFT404_PATH_FIXES";
const end = "# END_SOFT404_PATH_FIXES";

const redirectByFrom = new Map(SOFT404_PATH_REDIRECTS);
const redirectLines = [...redirectByFrom.entries()]
  .map(([from, to]) => `    ${from}    ${to};`)
  .join("\n");

const notFoundLines = SOFT404_HARD_NOT_FOUND.map((p) => `    ${p}    1;`).join("\n");

const block = `${start}
# Explicit Soft-404 crawl fixes (truncations / orphans). Checked before dish map.
map $lq_dish_path $lq_soft404_redirect {
    default "";
${redirectLines}
}
map $lq_dish_path $lq_soft404_gone {
    default 0;
${notFoundLines}
}
${end}`;

let conf = readFileSync(nginxPath, "utf8");
const i = conf.indexOf(start);
const j = conf.indexOf(end);
if (i >= 0 && j > i) {
  conf = conf.slice(0, i) + block + conf.slice(j + end.length);
} else {
  const anchor = "# END_AUTO_RECIPE_ALIAS_REDIRECTS";
  const k = conf.indexOf(anchor);
  if (k < 0) {
    console.error("Could not find recipe alias end marker");
    process.exit(1);
  }
  const insertAt = k + anchor.length;
  conf = conf.slice(0, insertAt) + "\n\n" + block + "\n" + conf.slice(insertAt);
}

writeFileSync(nginxPath, conf);
console.log(
  `Wrote ${SOFT404_PATH_REDIRECTS.length} soft404 redirects + ${SOFT404_HARD_NOT_FOUND.length} hard-404 paths`
);
