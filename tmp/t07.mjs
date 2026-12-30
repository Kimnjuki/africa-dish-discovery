import { copyFileSync, writeFileSync } from "node:fs";
import { patch } from "./patch.mjs";
copyFileSync("tmp/t07-files/lib-sitemap.mjs", "scripts/lib-sitemap.mjs");
writeFileSync("scripts/reconcile-sitemaps.mjs", `/**
 * Final sitemap pass, after the shells and the content ledger are written:
 * drops duplicates and URLs that redirect, are noindex, blocked or missing, and applies ledger dates.
 */
import { reconcileSitemaps } from "./lib-sitemap.mjs";

const { total, dropped } = reconcileSitemaps({ shells: true, dirs: ["public", "dist"] });
console.log(\`reconcile-sitemaps: \${total} URLs, \${dropped.length} dropped\`);
for (const d of dropped.slice(0, 30)) console.log(\`  dropped \${d}\`);
`);
writeFileSync("src/lib/indexHolds.mjs", `/**
 * Single recipes kept out of search while their content rights are reviewed.
 * Remove a slug here once the owner has cleared it.
 * @type {Record<string, string>}
 */
export const INDEX_HOLDS = {
  taameya: "Matches the cookbook-rights filter and shares quantities with the quarantined taameya-egypt-mina import.",
};

/** @param {string|null|undefined} slug */
export function isIndexHeld(slug) {
  return Boolean(slug) && Object.prototype.hasOwnProperty.call(INDEX_HOLDS, slug);
}
`);
patch("package.json", [[`node scripts/apply-content-dates.mjs &&`, `node scripts/apply-content-dates.mjs && node scripts/reconcile-sitemaps.mjs &&`]]);
patch("scripts/generate-sitemaps.mjs", [
  [`import { publishGateBlocks } from "../src/lib/publishGate.mjs";`, `import { publishGateBlocks } from "../src/lib/publishGate.mjs";\nimport { isIndexHeld } from "../src/lib/indexHolds.mjs";\nimport { readLedger } from "./lib-content-dates.mjs";\nimport { pathOf, reconcileSitemaps, sitemapFilter } from "./lib-sitemap.mjs";`],
  [`const today = new Date().toISOString().slice(0, 10);`, `const ledger = readLedger();\nconst rejectPath = sitemapFilter();\n/** Every URL written in this run, across all sitemap files. */\nconst written = new Set();`],
  [`  writeIndex(indexChildren);\n`, `  writeIndex(indexChildren);\n  reconcileSitemaps();\n`],
  [`    xml = xml.replace(\n      "</urlset>",\n      \`  <url>\\n    <loc>\${loc}</loc>\\n    <lastmod>\${today}</lastmod>\\n`, `    const day = formatLastmod(ledger[path]?.dateModified);\n    xml = xml.replace(\n      "</urlset>",\n      \`  <url>\\n    <loc>\${loc}</loc>\\n\${day ? \`    <lastmod>\${day}</lastmod>\\n\` : ""}`],
  [`  xml = xml.replace(/<lastmod>[^<]*<\\/lastmod>/g, \`<lastmod>\${today}</lastmod>\`);\n`, ``],
  [`function formatLastmod(value) {\n  if (!value) return today;\n  const d = new Date(value);\n  if (Number.isNaN(d.getTime())) return today;`, `/** "" when no real date is known; <lastmod> is optional. */\nfunction formatLastmod(value) {\n  if (!value) return "";\n  const d = new Date(value);\n  if (Number.isNaN(d.getTime())) return "";`],
  [`function urlEntry({ loc, lastmod, changefreq = "weekly", priority = "0.6", image }) {\n`, `function urlEntry({ loc, lastmod, changefreq = "weekly", priority = "0.6", image }) {\n  const path = pathOf(loc);\n  if (written.has(path) || rejectPath(path)) return "";\n  written.add(path);\n  const day = formatLastmod(ledger[path]?.dateModified || lastmod);\n`],
  [`    <loc>\${escapeXml(loc.startsWith("http") ? loc : \`\${site}\${loc}\`)}</loc>\n    <lastmod>\${formatLastmod(lastmod)}</lastmod>`, `    <loc>\${escapeXml(loc.startsWith("http") ? loc : \`\${site}\${loc}\`)}</loc>\${day ? \`\\n    <lastmod>\${day}</lastmod>\` : ""}`],
  [`function writeUrlset(filename, entries) {\n`, `function writeUrlset(filename, all) {\n  const entries = all.filter(Boolean);\n`],
  [`    <loc>\${site}/\${name}</loc>\n    <lastmod>\${today}</lastmod>\n`, `    <loc>\${site}/\${name}</loc>\n`],
  [`published_at: dates[i] || today,`, `published_at: dates[i] || "",`],
  [`if (RECIPE_EXCLUDE_SLUGS.has(publicSlug) || publishGateBlocks(publicSlug)) {`, `if (RECIPE_EXCLUDE_SLUGS.has(publicSlug) || publishGateBlocks(publicSlug) || isIndexHeld(publicSlug)) {`],
  [`const pagesForSitemap = [...staticPages, ...(collectionPages || [])];`, `// Keyed by path: database collections overlap the static list. The first entry wins.\nconst pagesForSitemap = [\n  ...[...staticPages, ...(collectionPages || [])]\n    .reduce((map, p) => (map.has(p.path) ? map : map.set(p.path, p)), new Map())\n    .values(),\n];`],
  [`      loc: p.path,\n      lastmod: today,\n`, `      loc: p.path,\n`],
  [`writeFileSync(resolve(publicDir, "sitemap-manifest.json"), JSON.stringify(summary, null, 2));\nconsole.log(JSON.stringify(summary, null, 2));`, `writeFileSync(resolve(publicDir, "sitemap-manifest.json"), JSON.stringify(summary, null, 2));\nreconcileSitemaps();\nconsole.log(readFileSync(resolve(publicDir, "sitemap-manifest.json"), "utf8"));`],
]);
patch("scripts/apply-bing-seo.mjs", [
  [`import { countryDisplayName, INDEXABLE_AFRICAN_COUNTRY_SLUGS }`, `import { readLedger } from "./lib-content-dates.mjs";\nimport { isoDay } from "../src/lib/contentDates.mjs";\nimport { countryDisplayName, INDEXABLE_AFRICAN_COUNTRY_SLUGS }`],
  [`  let added = 0;\n  for (const path of urls) {`, `  let added = 0;\n  const ledger = readLedger();\n  for (const path of urls) {`],
  [`    const block = \`  <url>\n    <loc>\${loc}</loc>\n    <lastmod>2026-12-19</lastmod>`, `    const day = isoDay(ledger[path]?.dateModified);\n    const block = \`  <url>\n    <loc>\${loc}</loc>\${day ? \`\\n    <lastmod>\${day}</lastmod>\` : ""}`],
]);
patch("scripts/prerender-seo.mjs", [
  [`import { publishGateBlocks } from "../src/lib/publishGate.mjs";`, `import { publishGateBlocks } from "../src/lib/publishGate.mjs";\nimport { isIndexHeld } from "../src/lib/indexHolds.mjs";`],
  [`if (!publishGateBlocks(canonicalRecipeSlug(recipe.slug))) continue;`, `const held = canonicalRecipeSlug(recipe.slug);\n      if (!publishGateBlocks(held) && !isIndexHeld(held)) continue;`],
  [`  publishHtml(\n    path,\n    shellPage(baseHtml, {\n      title,\n      description,\n      canonical,\n      h1,\n      path: \`/\${path}\`,\n    })\n  );`, `  const shell = shellPage(baseHtml, { title, description, canonical, h1, path: \`/\${path}\` });\n  // /install is an app utility: the app and nginx already keep it out of search.\n  publishHtml(path, path === "install" ? noindexShell(shell) : shell);`],
  [`  publishHtml("passport", passport);\n`, `  publishHtml("passport", passport);\n\n  publishHtml(\n    "pantry",\n    injectSeoMain(\n      noindexShell(\n        shellPage(baseHtml, {\n          title: "Pantry Matcher | Cook From What You Have | LadhaQuest",\n          description: "Add the African ingredients you have and instantly match recipes you can cook now — free to try, no sign-in required. Smart substitutions for diaspora kitchens.",\n          canonical: \`\${site}/pantry\`,\n          h1: "Cook from your pantry",\n          path: "/pantry",\n        })\n      ).replace(/<script type="application\\/ld\\+json">[\\s\\S]*?<\\/script>/gi, ""),\n      \`<main>\n          <h1>Cook from your pantry</h1>\n          <p>List the African ingredients you have and match recipes you can make now. Free to try — sign in later to sync across devices.</p>\n          <p><a href="/recipes">Browse recipes</a> · <a href="/auth">Sign in</a> · <a href="/">Home</a></p>\n        </main>\`\n    )\n  );\n`],
  [`function publishSupportingShells() {`, `function noindexShell(html) {\n  return html.replace(/<meta\\s+name="robots"\\s+content="[^"]*"\\s*\\/?>/i, \`<meta name="robots" content="noindex, follow" />\`);\n}\n\nfunction publishSupportingShells() {`],
]);
patch("src/pages/Pantry.tsx", [[`        canonical="https://www.ladhaquest.com/pantry"\n`, `        canonical="https://www.ladhaquest.com/pantry"\n        noIndex\n`]]);
patch("scripts/write-spa-routes-nginx.mjs", [[`|passport|install)`, `|passport|install|pantry)`]]);
patch("src/pages/RecipeDetail.tsx", [
  [`import { shouldNoIndexRecipe }`, `import { isIndexHeld } from "@/lib/indexHolds.mjs";\nimport { shouldNoIndexRecipe }`],
  [`          publishGateBlocks(publicSlug || slug) ||`, `          publishGateBlocks(publicSlug || slug) ||\n          isIndexHeld(publicSlug || slug) ||`],
]);
