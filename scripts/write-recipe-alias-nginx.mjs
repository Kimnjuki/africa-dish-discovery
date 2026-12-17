/**
 * Inject egypt-mina → base recipe 301 map into nginx.conf.
 * node scripts/write-recipe-alias-nginx.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { listRecipeAliasRedirectPaths } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginxPath = resolve(root, "nginx.conf");
if (!existsSync(nginxPath)) {
  console.error("nginx.conf missing");
  process.exit(1);
}

const start = "# BEGIN_AUTO_RECIPE_ALIAS_REDIRECTS";
const end = "# END_AUTO_RECIPE_ALIAS_REDIRECTS";
const paths = listRecipeAliasRedirectPaths();
const unique = new Map(paths);
if (unique.size !== paths.length) {
  console.warn(
    `Deduped recipe alias paths: ${paths.length} → ${unique.size}`
  );
}
const lines = [...unique.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([from, to]) => `    ${from}    ${to};`)
  .join("\n");

/** /recipes?recipe=loser → /recipe/winner (one hop; avoids GSC alternate chains). */
const queryLines = [...unique.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([from, to]) => {
    const loser = from.replace(/^\/recipe\//, "");
    return `    "${loser}"    ${to};`;
  })
  .join("\n");

const block = `${start}
# Near-duplicate cookbook slugs (GSC: chose different canonical than user).
map $uri $lq_recipe_alias_path {
    ~^(?<path>.+)/$  $path;
    default          $uri;
}
map $lq_recipe_alias_path $lq_recipe_alias_redirect {
    default "";
${lines}
}
# Legacy ?recipe= deep links: resolve aliases before emitting /recipe/{slug}.
map $arg_recipe $lq_recipes_query_dest {
    default "";
${queryLines}
}
${end}`;

let conf = readFileSync(nginxPath, "utf8");
const i = conf.indexOf(start);
const j = conf.indexOf(end);
if (i >= 0 && j > i) {
  conf = conf.slice(0, i) + block + conf.slice(j + end.length);
} else {
  const anchor = "# END_AUTO_DISH_RECIPE_REDIRECTS";
  const k = conf.indexOf(anchor);
  if (k < 0) {
    console.error("Could not find dish redirect end marker");
    process.exit(1);
  }
  const insertAt = k + anchor.length;
  conf = conf.slice(0, insertAt) + "\n\n" + block + conf.slice(insertAt);
}

writeFileSync(nginxPath, conf);
console.log(`Wrote ${unique.size} recipe alias redirects`);
