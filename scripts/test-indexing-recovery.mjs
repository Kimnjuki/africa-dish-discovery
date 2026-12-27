/**
 * Assert indexing-recovery shells, sitemaps, and redirect maps.
 *   node scripts/test-indexing-recovery.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { listSeoPillarPaths } from "../src/lib/seoPillars.mjs";
import {
  SOFT404_HARD_NOT_FOUND,
  SOFT404_PATH_REDIRECTS,
} from "../src/lib/soft404PathRedirects.mjs";
import { recipeSeoDescription, clipSeoDescription } from "../src/lib/seoDescription.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(root, "public");
const failures = [];

function assert(cond, message) {
  if (!cond) failures.push(message);
}

function read(rel) {
  const file = resolve(publicDir, rel);
  assert(existsSync(file), `missing ${rel}`);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

const redirects = new Map(SOFT404_PATH_REDIRECTS);
assert(
  redirects.get("/recipe/trida-handmade-pasta-with-chicken-algeria") ===
    "/recipe/trida-handmade-pasta-chicken-algeria",
  "trida old slug must 301 to the published recipe"
);
assert(
  redirects.get("/recipe/palava-sauce-liberia-ghana") === "/recipe/palava-sauce-liberia",
  "palava unpublished slug must 301 to the published sibling"
);
assert(
  redirects.get("/recipe/molokhia-egyptian-egypt") === "/recipe/molokhia-egyptian-green-soup",
  "molokhia unpublished slug must 301 to the published Egyptian recipe"
);
assert(
  redirects.get("/recipe/nkatenkwan-peanut-soup-gh") === "/recipe/nkatenkwan-gh",
  "nkatenkwan unpublished slug must 301 to the published Ghana recipe"
);
assert(
  !SOFT404_HARD_NOT_FOUND.includes("/recipe/white-bean-and-tomato-salad"),
  "published Egyptian white-bean salad must not stay hard-404"
);

const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
assert(
  nginx.includes("/recipe/trida-handmade-pasta-with-chicken-algeria    /recipe/trida-handmade-pasta-chicken-algeria;"),
  "nginx map missing trida recipe redirect"
);
assert(!nginx.includes("/recipe/white-bean-and-tomato-salad    1;"), "nginx still hard-404s white-bean salad");
assert(nginx.includes("location = /passport"), "nginx missing dedicated /passport shell");
assert(nginx.includes("return 410;"), "retired gone URLs should return 410");
assert(nginx.includes("location = /recipes/index.html"), "nginx missing Workbox /recipes/index.html shell");
assert(
  nginx.includes("location ~ ^/recipes/(?!index\\.html$)([^/]+)/?$"),
  "legacy /recipes/{slug} redirect still treats index.html as a recipe slug"
);

const pages = read("sitemap-pages.xml");
for (const path of [
  "/sahel-recipes",
  "/east-african-recipes",
  "/cameroonian-recipes",
  "/african-breakfast-recipes",
  "/african-street-food",
  "/african-drinks",
  "/academy",
  "/cooking-companion",
]) {
  assert(pages.includes(`https://www.ladhaquest.com${path}</loc>`), `sitemap-pages missing ${path}`);
}
for (const path of listSeoPillarPaths()) {
  assert(pages.includes(`https://www.ladhaquest.com${path}</loc>`), `sitemap-pages missing pillar ${path}`);
}

const recipes = read("sitemap-recipes.xml");
assert(
  recipes.includes("https://www.ladhaquest.com/recipe/white-bean-and-tomato-salad</loc>"),
  "published white-bean salad missing from recipe sitemap"
);
assert(
  recipes.includes("https://www.ladhaquest.com/recipe/trida-handmade-pasta-chicken-algeria</loc>"),
  "published trida recipe missing from recipe sitemap"
);
assert(
  recipes.includes("https://www.ladhaquest.com/recipe/molokhia-egyptian-green-soup</loc>"),
  "published molokhia recipe missing from recipe sitemap"
);
assert(
  recipes.includes("https://www.ladhaquest.com/recipe/nkatenkwan-gh</loc>"),
  "published nkatenkwan recipe missing from recipe sitemap"
);

const home = read("index.html");
for (const href of [
  "/sahel-recipes",
  "/east-african-recipes",
  "/african-street-food",
  "/academy",
  "/cooking-companion",
]) {
  assert(home.includes(`href="${href}"`), `homepage crawl nav missing ${href}`);
}

const blog = read("blog/index.html");
assert(blog.includes('href="/blog/moroccan-tagine-recipe"'), "blog listing missing child post links");
const blogPost = read("blog/moroccan-tagine-recipe/index.html");
assert(blogPost.includes("<h1>Moroccan Tagine"), "blog post H1 is not unique");
assert(!blogPost.includes("<h1>LadhaQuest — Authentic African Recipes"), "blog post still shows homepage H1");
assert(blogPost.includes("BlogPosting"), "blog post missing BlogPosting schema");
assert(blogPost.includes("dateModified"), "blog post missing dateModified");

const academy = read("academy/index.html");
assert(
  academy.includes('href="/academy/mise-en-place-african-kitchen"'),
  "academy listing missing lesson links"
);
const lesson = read("academy/mise-en-place-african-kitchen/index.html");
assert(lesson.includes("Chop, measure, and stage peppers"), "academy lesson missing full body");

const collections = read("collections/index.html");
assert(collections.includes('href="/collections/dishes-with-no-chilli"'), "collections listing missing DB collections");
assert(collections.includes('href="/collections/recipes-from-the-sahel"'), "collections listing missing Sahel collection");

const sahel = read("sahel-recipes/index.html");
assert(sahel.includes('href="/recipe/to-burkina-faso"') || sahel.includes('href="/recipe/kisra-sudan"'), "sahel hub missing published recipe outlinks");
assert(sahel.includes("Featured recipes"), "sahel hub missing featured recipes heading");
const eastAfrican = read("east-african-recipes/index.html");
assert(/href="\/recipe\//.test(eastAfrican), "east-african hub missing recipe outlinks");
for (const path of listSeoPillarPaths()) {
  const html = read(`${path.replace(/^\//, "")}/index.html`);
  assert(/href="\/recipe\//.test(html), `${path} missing recipe outlinks`);
}
const mali = read("country/mali/index.html");
assert(mali.includes('href="/malian-recipes"') || mali.includes('href="/sahel-recipes"'), "Mali country hub missing Sahel/Malian crawl links");
assert(mali.includes('href="/sahel-recipes"'), "Mali country hub missing /sahel-recipes");
assert(sahel.includes('href="/academy"'), "sahel shell header missing academy crawl link");

const egypt = read("country/egypt/index.html");
assert(egypt.includes("/recipe/white-bean-and-tomato-salad"), "Egypt hub should link the restored published salad");
assert(egypt.includes("dateModified"), "country schema missing dateModified");

const salad = read("recipe/white-bean-and-tomato-salad/index.html");
assert(salad.includes("<h1>White Bean"), "white-bean recipe shell missing unique H1");
assert(!/Cook White Bean/.test(salad), "white-bean meta still uses boilerplate suffix");

const garri = existsSync(resolve(publicDir, "recipe/garri-nigeria/index.html"))
  ? read("recipe/garri-nigeria/index.html")
  : "";
if (garri) {
  assert(garri.includes("Keep cooking"), "priority recipe shell missing related internal links");
  assert(garri.includes("2 cups garri"), "garri shell should use the stored ingredient display line");
  assert(!/1 piece Garri/i.test(garri), "garri shell still shows placeholder piece units");
  assert(!/min prep/.test(garri) || /day|hour|min prep/.test(garri), "recipe times not humanized");
  const words = garri
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  assert(words >= 250, `garri shell still thin (${words} words)`);
}

const passport = read("passport/index.html");
assert(passport.includes('content="noindex, follow"'), "passport shell missing noindex");
assert(passport.includes('href="https://www.ladhaquest.com/passport"'), "passport canonical is not self");
assert(!passport.includes("<h1>LadhaQuest — Authentic African Recipes"), "passport still uses homepage H1");

const desc = recipeSeoDescription({
  name: "Garri",
  country: "Nigeria",
  summary:
    "Garri is a toasted cassava granule eaten across Nigeria as eba, soaked cereal, or a crunchy snack with groundnuts.",
});
assert(!desc.includes("Cook Garri, a Nigeria dish"), "recipe description still appends boilerplate");
assert(!desc.includes("…"), "recipe description still clipped with an ellipsis");
assert(clipSeoDescription("Short copy") === "Short copy", "clipSeoDescription mutated short copy");

const hard404 = new Set(SOFT404_HARD_NOT_FOUND);
const redirectSources = new Set(SOFT404_PATH_REDIRECTS.map(([from]) => from));
const hubRoots = ["index.html", "country", "collections", "blog", "academy", "sahel-recipes"];

function walkHtml(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkHtml(full, acc);
    else if (name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

const hubFiles = [];
for (const rel of hubRoots) {
  const full = resolve(publicDir, rel);
  if (!existsSync(full)) continue;
  if (statSync(full).isDirectory()) walkHtml(full, hubFiles);
  else hubFiles.push(full);
}

for (const file of hubFiles) {
  const html = readFileSync(file, "utf8");
  const hrefs = [...html.matchAll(/href="(\/recipe\/[^"#?]+)"/g)].map((m) => m[1].replace(/\/$/, ""));
  for (const href of hrefs) {
    if (hard404.has(href)) failures.push(`${file} links hard-404 ${href}`);
    if (redirectSources.has(href)) failures.push(`${file} links redirecting recipe ${href}`);
  }
}

if (failures.length) {
  console.error(`FAILED ${failures.length} indexing-recovery checks:`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("indexing-recovery checks passed");
