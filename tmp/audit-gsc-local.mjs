import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SOFT404_PATH_REDIRECTS, SOFT404_HARD_NOT_FOUND } from "../src/lib/soft404PathRedirects.mjs";
import { listRecipeAliasRedirectPaths, asciiFoldSlug, canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const urls = readFileSync(resolve(root, "tmp/gsc-validate-urls.txt"), "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean);

const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
function mapFromNginx(header) {
  const block = nginx.split(header)[1]?.split(/\r?\nmap /)[0] || "";
  const map = new Map();
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s+(\/\S+)\s+(\/\S+);/);
    if (m) map.set(m[1], m[2]);
  }
  return map;
}
const soft = new Map(SOFT404_PATH_REDIRECTS);
const dish = mapFromNginx("map $lq_dish_path $lq_dish_recipe_redirect {");
const alias = new Map(listRecipeAliasRedirectPaths());
const gone = new Set(SOFT404_HARD_NOT_FOUND);

function resolvePath(pathname) {
  const hops = [];
  let path = pathname.replace(/\/$/, "") || "/";
  for (let i = 0; i < 5; i++) {
    hops.push(path);
    if (gone.has(path) && !soft.has(path)) return { path, hops, gone: true };
    const next = soft.get(path) || dish.get(path) || alias.get(path) || null;
    if (!next || next === path) break;
    path = next;
  }
  return { path, hops, gone: false };
}

function schemaInfo(slug) {
  const file = resolve(root, "public/recipe", slug, "index.html");
  if (!existsSync(file)) return { shell: false };
  const html = readFileSync(file, "utf8");
  const m = html.match(/"@type":"Recipe"[\s\S]*?<\/script>/);
  const image = html.match(/"image":\[?"([^"]+)"/);
  const name = html.match(/"@type":"Recipe","name":"([^"]+)"/) || html.match(/"name":"([^"]+)","description"/);
  const badSteps = /"text":"[0-9]+"/.test(html);
  return {
    shell: true,
    recipe: Boolean(m),
    name: name?.[1] || "",
    image: image?.[1] || "",
    badSteps,
  };
}

const failing = [];
for (const url of urls) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  const resolved = resolvePath(pathname);
  const issues = [];
  if (resolved.gone) issues.push("gone");
  if (resolved.path.startsWith("/country/") || resolved.path === "/countries") issues.push("country");
  let slug = "";
  if (resolved.path.startsWith("/recipe/")) slug = resolved.path.slice("/recipe/".length);
  else if (resolved.path.startsWith("/dish/") || resolved.path.startsWith("/story/")) {
    issues.push("not-recipe");
  } else if (!resolved.path.startsWith("/recipe/")) {
    issues.push("not-recipe");
  }
  if (slug) {
    const info = schemaInfo(slug);
    if (!info.shell) issues.push("missing-shell");
    else {
      if (!info.recipe) issues.push("no-recipe-schema");
      if (!info.name) issues.push("missing-name");
      if (!info.image) issues.push("missing-image");
      if (info.badSteps) issues.push("numeric-steps");
    }
  }
  if (issues.length) failing.push({ url, final: resolved.path, hops: resolved.hops, issues });
}

console.log(JSON.stringify({ total: urls.length, failing: failing.length, failing }, null, 2));
