import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";
import { canonicalRecipeSlug } from "../src/lib/recipeSlugAliases.mjs";

const redirectMap = new Map(SOFT404_PATH_REDIRECTS);

function walkHtml(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkHtml(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

function redirectOf(pathname) {
  if (redirectMap.has(pathname)) return redirectMap.get(pathname);
  const noSlash = pathname.replace(/\/$/, "") || "/";
  if (redirectMap.has(noSlash)) return redirectMap.get(noSlash);
  if (redirectMap.has(`${noSlash}/`)) return redirectMap.get(`${noSlash}/`);
  return null;
}

const issues = [];
for (const file of walkHtml("public")) {
  const html = readFileSync(file, "utf8");
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    let path = href;
    if (path.startsWith("https://www.ladhaquest.com")) path = path.slice("https://www.ladhaquest.com".length) || "/";
    if (!path.startsWith("/")) continue;
    path = path.split("#")[0];
    const decoded = decodeURIComponent(path);
    const redir = redirectOf(path) || redirectOf(decoded);
    if (redir && redir !== path && redir !== decoded && !String(redir).endsWith(path.replace(/\/$/, ""))) {
      issues.push({ file: file.replace(/\\/g, "/"), href: decoded, redir });
    }
    const recipe = decoded.match(/^\/recipe\/([^/?#]+)/);
    if (recipe) {
      const canon = canonicalRecipeSlug(recipe[1]);
      if (canon !== recipe[1]) issues.push({ file: file.replace(/\\/g, "/"), href: decoded, redir: `/recipe/${canon}`, kind: "alias" });
      if (!existsSync(`public/recipe/${canon}/index.html`) && !redirectOf(`/recipe/${canon}`) && !redirectOf(`/recipe/${recipe[1]}`)) {
        issues.push({ file: file.replace(/\\/g, "/"), href: decoded, redir: "MISSING_SHELL", kind: "missing" });
      }
    }
  }
}

const uniq = [];
const seen = new Set();
for (const i of issues) {
  const key = `${i.href}|${i.redir}|${i.file}`;
  if (seen.has(key)) continue;
  seen.add(key);
  uniq.push(i);
}
console.log("issues", uniq.length);
const byHref = {};
for (const i of uniq) byHref[i.href] = (byHref[i.href] || 0) + 1;
console.log(Object.entries(byHref).sort((a, b) => b[1] - a[1]));
console.log(uniq.slice(0, 40));

for (const slug of ["ful-medames-egypt", "nyama-choma-kenya", "soupou-kandja-senegal", "ful-medames-sudan"]) {
  const ri = readFileSync("public/recipe-index/index.html", "utf8");
  console.log(slug, {
    shell: existsSync(`public/recipe/${slug}/index.html`),
    inIndex: ri.includes(`/recipe/${slug}`),
    redirect: redirectOf(`/recipe/${slug}`),
  });
}
