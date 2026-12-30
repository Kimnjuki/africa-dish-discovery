import { readFileSync, writeFileSync } from "node:fs";
import { patch } from "./patch.mjs";
import { indexableRecipes, parseCsv, pathOf, toCsv } from "../scripts/lib-seo-worklist.mjs";
import { recipePhotoCredit } from "../src/lib/recipePhotoCredits.mjs";

const items = indexableRecipes();
const norm = (s) => String(s).toLowerCase().replace(/[\s_]+/g, " ");
const wrong = new Map(parseCsv(readFileSync("output/recipe-photos-not-showing-the-dish-2026-12-30.csv", "utf8")).map((r) => [pathOf(r.Page), r["What the photo file is"]]));
const lines = [];
for (const { slug, recipe } of items) {
  const c = recipePhotoCredit(recipe);
  const w = wrong.get(`/recipe/${slug}`);
  if (!c || !w) continue;
  let file = c.source.split("File:")[1] || "";
  try { file = decodeURIComponent(file); } catch {}
  if (norm(file) === norm(w)) lines.push(`  ${JSON.stringify(slug)}: ${JSON.stringify(c.source)},`);
}
writeFileSync("src/lib/recipeSchemaPhoto.mjs", `/**
 * Which picture may go into Recipe JSON-LD. Google expects a photo of the finished dish,
 * so stock photos, illustrations, photos known to show something else and the site logo
 * are left out. Such pages give up the recipe rich result until a real photo replaces them.
 */
import { isRecipeIllustration, recipePhotoCredit } from "./recipePhotoCredits.mjs";
import { recipeSchemaImageList } from "./recipeSchemaImages.mjs";

const STOCK = /^https?:\\/\\/([^/]+\\.)?(unsplash|pexels|pixabay)\\.com\\//i;

/** Slug -> source of the photo that does not show the dish. A different photo clears the entry. */
export const PHOTOS_NOT_SHOWING_DISH = {
${lines.join("\n")}
};

/**
 * @param {{ slug?: string|null, image_url?: string|null }|null|undefined} recipe
 * @returns {""|"missing"|"stock"|"illustration"|"wrong_dish"}
 */
export function schemaPhotoProblem(recipe) {
  const url = String(recipe?.image_url || "").trim();
  if (!recipeSchemaImageList(url).length) return "missing";
  if (STOCK.test(url)) return "stock";
  if (isRecipeIllustration(recipe)) return "illustration";
  const wrong = recipe?.slug ? PHOTOS_NOT_SHOWING_DISH[recipe.slug] : "";
  if (wrong && recipePhotoCredit(recipe)?.source === wrong) return "wrong_dish";
  return "";
}

/** @returns {string[]} Empty when the recipe has no suitable photo. */
export function recipeSchemaPhotos(recipe, siteOrigin) {
  return schemaPhotoProblem(recipe) ? [] : recipeSchemaImageList(recipe.image_url, siteOrigin);
}
`);
writeFileSync("src/lib/recipeBreadcrumbs.mjs", `/** Home > Country > Dish, shared by the prerendered shell and the app. */
import { INDEXABLE_AFRICAN_COUNTRY_SLUGS, canonicalCountrySlug, countryDisplayName } from "./countryCanonical.mjs";

const SITE = "https://www.ladhaquest.com";
export const BREADCRUMB_SCHEMA_ID = "breadcrumb-schema";

/** @returns {{ label: string, href?: string }[]} */
export function recipeBreadcrumbs(country, dish) {
  const slug = country ? canonicalCountrySlug(country) : null;
  const parent = slug && INDEXABLE_AFRICAN_COUNTRY_SLUGS.has(slug)
    ? { label: countryDisplayName(slug) || country, href: \`/country/\${slug}\` }
    : { label: "Recipes", href: "/recipe-index" };
  return [{ label: "Home", href: "/" }, parent, { label: dish }];
}

/**
 * @param {{ label: string, href?: string }[]} items
 * @param {string} [path] Page the trail belongs to; gives the list a stable @id.
 */
export function breadcrumbSchema(items, path) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    ...(path ? { "@id": \`\${SITE}\${path}#breadcrumb\` } : {}),
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: \`\${SITE}\${c.href}\` } : path && i === items.length - 1 ? { item: \`\${SITE}\${path}\` } : {}),
    })),
  };
}
`);
patch("src/lib/recipeSchemaImages.mjs", [
  [` * proxies without the noindex header. Other Googlebot-blocked publisher\n * hosts still fall back to the site og-image.`, ` * proxies without the noindex header. Other Googlebot-blocked publisher\n * hosts fall back to the site og-image for link previews only; Recipe JSON-LD omits them.`],
  [` * Build a Gallery-friendly image list: absolute URLs Googlebot can fetch.\n * Unsplash keeps multi-size crops; proxied / Supabase uses a single public URL.\n * Always ends with at least one working URL.`, ` * Absolute image URLs Googlebot can fetch, or [] when there is none.\n * Unsplash keeps multi-size crops; everything else uses a single URL.`],
  [`  const fallback = \`\${siteOrigin}/og-image.jpg\`;\n  const absolute = toAbsoluteImageUrl(url, siteOrigin);\n`, `  const fallback = \`\${siteOrigin}/og-image.jpg\`;\n  const absolute = toAbsoluteImageUrl(url, siteOrigin);\n  if (absolute === fallback || absolute === FALLBACK) return [];\n`],
  [`      const primary = \`\${u.origin}\${u.pathname}\`;\n      return primary === fallback ? [fallback] : [primary, fallback];`, `      return [\`\${u.origin}\${u.pathname}\`];`],
  [`  if (absolute === fallback) return [fallback];\n  return [absolute, fallback];`, `  return [absolute];`],
]);
patch("scripts/test-recipe-jsonld.ts", [
  [`1280px-Example.jpg",\n    "https://www.ladhaquest.com/og-image.jpg",\n`, `1280px-Example.jpg",\n`],
  [`assert.deepEqual(recipeSchemaImageList(null), ["https://www.ladhaquest.com/og-image.jpg"]);`, `assert.deepEqual(recipeSchemaImageList(null), []);\nassert.deepEqual(recipeSchemaImageList("https://www.foodandwine.com/thmb/example.jpg"), []);\nassert.deepEqual(recipeSchemaPhotos({ slug: "x", image_url: "https://images.unsplash.com/photo-1?w=800" }), []);\nassert.deepEqual(recipeSchemaPhotos({ slug: "x", image_url: fromRender[0].replace("/x.jpg", "/recipe-images/illustrations/x.jpg") }), []);\nassert.deepEqual(recipeSchemaPhotos({ slug: "x", image_url: fromRender[0] }), fromRender);\nassert.deepEqual(recipeBreadcrumbs("Kenya", "Chapati").map((c) => c.label), ["Home", "Kenya", "Chapati"]);\nassert.equal(recipeBreadcrumbs("", "Chapati")[1].href, "/recipe-index");`],
  [`import assert from "node:assert/strict";`, `import assert from "node:assert/strict";\nimport { recipeSchemaPhotos } from "../src/lib/recipeSchemaPhoto.mjs";\nimport { recipeBreadcrumbs } from "../src/lib/recipeBreadcrumbs.mjs";`],
]);
patch("scripts/patch-recipe-schema-images.mjs", [
  [`        const nextImages = recipeSchemaImageList(first);\n        node.image = nextImages;`, `        const nextImages = recipeSchemaImageList(first);\n        if (nextImages.length) node.image = nextImages;\n        else delete node.image;`],
  [`              step.image = toAbsoluteImageUrl(step.image || nextImages[0]);`, `              const [stepImage] = recipeSchemaImageList(step.image);\n              if (stepImage) step.image = stepImage;\n              else delete step.image;`],
]);
patch("scripts/generate-sitemaps.mjs", [
  [`import { toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";`, `import { recipeSchemaPhotos } from "../src/lib/recipeSchemaPhoto.mjs";`],
  [`      image: r.image_url\n        ? {\n            loc: toAbsoluteImageUrl(r.image_url, site),`, `      image: recipeSchemaPhotos(r, site).length\n        ? {\n            loc: recipeSchemaPhotos(r, site)[0],`],
  [`filter((r) => absoluteUrl(r.image_url)).length`, `filter((r) => recipeSchemaPhotos(r, site).length).length`],
]);
patch("scripts/prerender-seo.mjs", [
  [`import { recipeSchemaImageList, toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";`, `import { recipeSchemaImageList, toAbsoluteImageUrl } from "../src/lib/recipeSchemaImages.mjs";\nimport { recipeSchemaPhotos } from "../src/lib/recipeSchemaPhoto.mjs";\nimport { BREADCRUMB_SCHEMA_ID, breadcrumbSchema, recipeBreadcrumbs } from "../src/lib/recipeBreadcrumbs.mjs";`],
  [`  const images = recipeSchemaImageList(recipe.image_url, site);\n  const image = images[0] || toAbsoluteImageUrl(null, site);`, `  const images = recipeSchemaPhotos({ slug: publicSlug, image_url: recipe.image_url }, site);\n  // Link previews may still use whatever picture the page shows.\n  const image = recipeSchemaImageList(recipe.image_url, site)[0] || toAbsoluteImageUrl(null, site);\n  const crumbs = recipeBreadcrumbs(recipe.country, recipe.name);`],
  [`    description,\n    image: images,\n`, `    description,\n    ...(images.length ? { image: images } : {}),\n`],
  [`    recipeYield: \`\${recipe.servings || 4} servings\`,`, `    ...(recipe.servings ? { recipeYield: \`\${recipe.servings} servings\` } : {}),`],
  [`      // Google recommends image or video on HowToStep; use recipe hero when no step photo.\n      image: image,`, `      // Google recommends image or video on HowToStep; use recipe hero when no step photo.\n      ...(images.length ? { image: images[0] } : {}),`],
  [`    thumbnailFallback: image,`, `    thumbnailFallback: images[0],`],
  [`    \${\n      photoCredit\n        ? \`<p>Photo: <a href="\${escapeHtml(photoCredit.source)}">\${escapeHtml(photoCredit.author)}</a>, <a href="\${escapeHtml(photoCredit.licenseUrl)}">\${escapeHtml(photoCredit.license)}</a>, via \${escapeHtml(photoCredit.via)} (resized)</p>\`\n        : isRecipeIllustration(recipe)\n          ? \`<p>\${escapeHtml(ILLUSTRATION_LABEL)}</p>\`\n          : ""\n    }\n`, ``],
  [`    <p>\${escapeHtml(description)}</p>\n    <p><strong>Country:</strong>`, `    <p>\${escapeHtml(description)}</p>\n    \${heroHtml(recipe, photoCredit)}\n    <p><strong>Country:</strong>`],
  [`  const recipeMain = \`<main>\n`, `  const recipeMain = \`<main>\n          <nav aria-label="Breadcrumb"><ol>\${crumbs.map((c) => (c.href ? \`<li><a href="\${escapeHtml(c.href)}">\${escapeHtml(c.label)}</a></li>\` : \`<li aria-current="page">\${escapeHtml(c.label)}</li>\`)).join("")}</ol></nav>\n`],
  [`  const schemaScripts = [\n    \`<script type="application/ld+json" id="recipe-schema-\${escapeHtml(recipe.slug || "")}">\${JSON.stringify(schema)}</script>\`,`, `  const schemaScripts = [\n    \`<script type="application/ld+json" id="recipe-schema-\${escapeHtml(recipe.slug || "")}">\${JSON.stringify(schema)}</script>\`,\n    \`<script type="application/ld+json" id="\${BREADCRUMB_SCHEMA_ID}">\${JSON.stringify(breadcrumbSchema(crumbs, \`/recipe/\${publicSlug}\`))}</script>\`,`],
  [`function injectMeta(html,`, `/** Hero picture with its credit. Same URL and size as the app requests, so it loads once. */\nfunction heroHtml(recipe, credit) {\n  const src = recipeImageUrl(recipe.image_url);\n  if (!src || src.endsWith("/placeholder.svg")) return "";\n  const drawn = isRecipeIllustration(recipe);\n  const caption = credit\n    ? \`Photo: <a href="\${escapeHtml(credit.source)}">\${escapeHtml(credit.author)}</a>, <a href="\${escapeHtml(credit.licenseUrl)}">\${escapeHtml(credit.license)}</a>, via \${escapeHtml(credit.via)} (resized)\`\n    : drawn ? escapeHtml(ILLUSTRATION_LABEL) : "";\n  return \`<figure><img src="\${escapeHtml(src)}" width="1200" height="900" alt="\${escapeHtml(drawn ? \`Illustration of \${recipe.name}\` : recipe.name)}" loading="eager" fetchpriority="high" />\${caption ? \`<figcaption>\${caption}</figcaption>\` : ""}</figure>\`;\n}\n\nfunction injectMeta(html,`],
]);
patch("index.html", [[`      #seo-shell a { color: #9a3412; }\n`, `      #seo-shell a { color: #9a3412; }\n      #seo-shell figure { margin: 1rem 0; }\n      #seo-shell figure img { display: block; width: 100%; height: auto; max-height: 24rem; object-fit: cover; }\n      #seo-shell figcaption { font-size: 0.8rem; }\n      #seo-shell nav[aria-label="Breadcrumb"] ol { display: flex; flex-wrap: wrap; gap: 0.5rem; list-style: none; padding: 0; }\n      #seo-shell nav[aria-label="Breadcrumb"] li + li::before { content: "› "; }\n`]]);
patch("src/components/seo/Breadcrumbs.tsx", [
  [`import { Link } from "react-router-dom";`, `import { useEffect } from "react";\nimport { Link } from "react-router-dom";`],
  [`import { ChevronRight } from "lucide-react";`, `import { ChevronRight } from "lucide-react";\nimport { BREADCRUMB_SCHEMA_ID, breadcrumbSchema } from "@/lib/recipeBreadcrumbs.mjs";`],
  [/const SITE = [\s\S]*?\n  };\n/, `export const Breadcrumbs = ({ items, path }: { items: Crumb[]; path?: string }) => {\n  const jsonLd = breadcrumbSchema(items, path);\n  // This trail replaces the one in the prerendered shell.\n  useEffect(() => {\n    document.getElementById(BREADCRUMB_SCHEMA_ID)?.remove();\n  }, []);\n`],
]);
patch("src/components/seo/PageMeta.tsx", [
  [`import { ARTICLE_SCHEMA_ID } from '@/lib/articleSchema.mjs';`, `import { ARTICLE_SCHEMA_ID } from '@/lib/articleSchema.mjs';\nimport { BREADCRUMB_SCHEMA_ID } from '@/lib/recipeBreadcrumbs.mjs';`],
  [`    if (!isDatedArticle(here)) {`, `    const trail = document.getElementById(BREADCRUMB_SCHEMA_ID);\n    if (trail && !trail.textContent?.includes(\`"https://www.ladhaquest.com\${here}#breadcrumb"\`)) trail.remove();\n    if (!isDatedArticle(here)) {`],
]);
patch("src/pages/RecipeDetail.tsx", [
  [`import { Breadcrumbs } from "@/components/seo/Breadcrumbs";`, `import { Breadcrumbs } from "@/components/seo/Breadcrumbs";\nimport { recipeBreadcrumbs } from "@/lib/recipeBreadcrumbs.mjs";`],
  [/          <Breadcrumbs\n            items=\{\[[\s\S]*?\]\}\n          \/>/, `          <Breadcrumbs\n            items={recipeBreadcrumbs(recipe?.country || country, recipe?.name || title)}\n            path={recipe ? \`/recipe/\${publicSlug || slug}\` : undefined}\n          />`],
]);
patch("src/components/seo/RecipeSchema.tsx", [
  [`import { recipeSchemaImageList, toAbsoluteImageUrl } from "@/lib/recipeSchemaImages";`, `import { recipeSchemaImageList } from "@/lib/recipeSchemaImages";\nimport { recipeSchemaPhotos } from "@/lib/recipeSchemaPhoto.mjs";`],
  [`    // Absolute multi-size URLs for Google Recipe Gallery CTR (never placeholder.svg).\n    const images = recipeSchemaImageList(recipe.image_url, siteOrigin);`, `    // Only a photo of the dish; otherwise the image is left out.\n    const images = recipeSchemaPhotos({ slug: canonicalRecipeSlug(slug), image_url: recipe.image_url }, siteOrigin);`],
  [`      image: images,\n`, `      image: images.length ? images : undefined,\n`],
  [`      recipeYield: \`\${recipe.servings || 4} servings\`,`, `      recipeYield: recipe.servings ? \`\${recipe.servings} servings\` : undefined,`],
  [`            const stepImage = toAbsoluteImageUrl(\n              stepObj?.image || stepObj?.image_url || recipe.image_url,\n              siteOrigin\n            );`, `            const stepImage = recipeSchemaImageList(stepObj?.image || stepObj?.image_url, siteOrigin)[0] || images[0];`],
]);
const { schemaPhotoProblem } = await import("../src/lib/recipeSchemaPhoto.mjs");
const rows = items.map(({ slug, recipe }) => ({ slug, name: recipe.name, country: recipe.country, problem: schemaPhotoProblem({ slug, image_url: recipe.image_url }), image_url: recipe.image_url || "", photo_source: recipePhotoCredit(recipe)?.source || "" })).filter((r) => r.problem);
writeFileSync("output/t10-recipes-without-schema-image.csv", toCsv(rows));
const c = {}; for (const r of rows) c[r.problem] = (c[r.problem] || 0) + 1;
console.log(lines.length, c, rows.length);
