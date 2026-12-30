import { patch } from "./patch.mjs";
const imp = `import { UpdatedDate } from "@/components/seo/ContentDates";\n`;
patch("scripts/prerender-seo.mjs", [
  [`import { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";`, `import { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";\nimport { ARTICLE_PILLARS, schemaDates } from "../src/lib/contentDates.mjs";\nimport { readLedger } from "./lib-content-dates.mjs";`],
  [`const SEO_DATE = new Date().toISOString().slice(0, 10);`, `/** Known dates. scripts/apply-content-dates.mjs has the final say once every shell is finished. */\nconst LEDGER = readLedger();\nconst modifiedOn = (path) => (LEDGER[path]?.dateModified ? { dateModified: LEDGER[path].dateModified } : {});`],
  [`    ...(published ? { datePublished: published } : {}),\n    dateModified: modified || SEO_DATE,`, `    ...schemaDates({ datePublished: published, dateModified: modified }),`],
  [`/** Topic hubs written as articles, not recipe listings. */\nconst ARTICLE_PILLARS = new Set(["/african-breakfast-recipes", "/african-staple-foods"]);\n\n`, ``],
  [`  const photoCredit = recipePhotoCredit(recipe);\n`, `  const photoCredit = recipePhotoCredit(recipe);\n  const dates = LEDGER[\`/recipe/\${publicSlug}\`] || { datePublished: recipe.created_at, dateModified: recipeModifiedDate(recipe) };\n`],
  [`    datePublished: recipe.created_at || undefined,\n    dateModified: recipeModifiedDate(recipe),`, `    ...schemaDates(dates),`],
  [`        published: recipe.created_at,\n        modified: recipeModifiedDate(recipe),`, `        published: dates.datePublished,\n        modified: dates.dateModified,`],
  [`      dateModified: SEO_DATE,\n`, `      ...modifiedOn(path),\n`],
  [`articleSchema({ headline: h1, description, url: canonical })`, `articleSchema({ headline: h1, description, url: canonical, published: LEDGER[path]?.datePublished, modified: LEDGER[path]?.dateModified })`],
  [`    publishedAt: post.publishedAt || SEO_DATE,\n    updatedAt: post.publishedAt || SEO_DATE,`, `    publishedAt: post.publishedAt || "",\n    updatedAt: post.publishedAt || "",`],
  [`  const published = String(post.publishedAt || post.published_at || SEO_DATE).slice(0, 10);\n  const modified = String(post.updatedAt || post.updated_at || published).slice(0, 10);`, `  const published = String(post.publishedAt || post.published_at || "").slice(0, 10);\n  const modified = String(post.updatedAt || post.updated_at || published).slice(0, 10);`],
  [`<p><strong>Published:</strong> \${escapeHtml(published)} · <a`, `<p>\${published ? \`<strong>Published:</strong> \${escapeHtml(published)} · \` : ""}<a`],
  [`    datePublished: published,\n    dateModified: modified,`, `    ...schemaDates({ datePublished: published, dateModified: modified }),`],
  [`      dateModified: SEO_DATE,`, `      ...schemaDates(LEDGER[\`/academy/\${lesson.slug}\`]),`],
  [`        dateModified: SEO_DATE,`, `        ...modifiedOn(\`/country/\${slug}\`),`],
]);
patch("package.json", [[`node scripts/apply-bing-seo.mjs &&`, `node scripts/apply-bing-seo.mjs && node scripts/apply-content-dates.mjs &&`]]);
patch("scripts/apply-bing-seo.mjs", [[
  `  out = out.replace(/<main>[\\s\\S]*?<\\/main>/i, mainHtml);`,
  `  out = out.replace(/<main>[\\s\\S]*?<\\/main>/i, mainHtml);\n  // The template's WebPage node describes /countries.\n  const h1 = decodeHtml(mainHtml.match(/<h1>([^<]*)<\\/h1>/)?.[1] || title);\n  out = out.replace(/<script type="application\\/ld\\+json">(\\{[^<]*"@type":"WebPage"[\\s\\S]*?)<\\/script>/, (_m, body) => {\n    const { dateModified, ...page } = JSON.parse(body);\n    return \`<script type="application/ld+json">\${JSON.stringify({ ...page, name: h1, description, url: canonical })}</script>\`;\n  });`,
]]);
patch("src/components/seo/RecipeSchema.tsx", [
  [`import { ingredientToText } from "@/lib/recipeUnits";`, `import { ingredientToText } from "@/lib/recipeUnits";\nimport { useContentDates } from "@/hooks/useContentDates";\nimport { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";`],
  [`}: RecipeSchemaProps) => {\n  useEffect(() => {\n    const slug = recipe.slug || "";`, `}: RecipeSchemaProps) => {\n  const { dates, pending } = useContentDates(recipe.slug ? \`/recipe/\${canonicalRecipeSlug(recipe.slug)}\` : null);\n  useEffect(() => {\n    if (pending) return;\n    const slug = recipe.slug || "";`],
  [`      datePublished: recipe.created_at || undefined,\n      dateModified: recipeModifiedDate(recipe),`, `      datePublished: (dates ? dates.datePublished : recipe.created_at) || undefined,\n      dateModified: dates?.dateModified || recipeModifiedDate(recipe),`],
  [`}, [recipe, authorName, authorUrl, rating, siteOrigin]);`, `}, [recipe, authorName, authorUrl, rating, siteOrigin, dates, pending]);`],
]);
patch("src/pages/RecipeDetail.tsx", [
  [`import { RelatedLinks }`, imp + `import { recipeModifiedDate } from "@/lib/recipeModifiedDate.mjs";\nimport { RelatedLinks }`],
  [`                  <RecipeRecordStatus`, `                  <UpdatedDate\n                    path={\`/recipe/\${publicSlug || slug}\`}\n                    fallback={{ datePublished: recipe.created_at || undefined, dateModified: recipeModifiedDate(recipe) }}\n                    className="mt-3 text-xs text-muted-foreground"\n                  />\n                  <RecipeRecordStatus`],
]);
patch("src/components/blog/BlogSchema.tsx", [
  [`import { BlogPost } from '@/data/blogPosts';`, `import { BlogPost } from '@/data/blogPosts';\nimport { useContentDates } from '@/hooks/useContentDates';`],
  [`export const BlogSchema = ({ post }: BlogSchemaProps) => {\n  useEffect(() => {`, `export const BlogSchema = ({ post }: BlogSchemaProps) => {\n  const { dates, pending } = useContentDates(\`/blog/\${post.slug}\`);\n  useEffect(() => {\n    if (pending) return;`],
  [`      "datePublished": post.publishedAt,\n      "dateModified": post.publishedAt,`, `      "datePublished": dates?.datePublished || post.publishedAt,\n      "dateModified": dates?.dateModified || post.publishedAt,`],
  [`}, [post]);`, `}, [post, dates, pending]);`],
]);
patch("src/pages/BlogArticle.tsx", [
  [`import { RelatedLinks }`, imp + `import { RelatedLinks }`],
  [`                  {formatDate(post.publishedAt)}\n                </span>`, `                  {formatDate(post.publishedAt)}\n                </span>\n                <UpdatedDate path={\`/blog/\${post.slug}\`} fallback={{ datePublished: post.publishedAt, dateModified: post.publishedAt }} className="" />`],
]);
patch("src/pages/AcademyLesson.tsx", [
  [`import { RelatedLinks }`, imp + `import { RelatedLinks }`],
  [`<p className="mb-8 text-muted-foreground">{lesson.summary}</p>`, `<p className="mb-8 text-muted-foreground">{lesson.summary}</p>\n        <UpdatedDate path={\`/academy/\${lesson.slug}\`} className="-mt-6 mb-8 text-sm text-muted-foreground" />`],
]);
patch("src/pages/ComparisonGuide.tsx", [
  [`import { PageMeta }`, imp + `import { PageMeta }`],
  [`<p className="text-muted-foreground leading-relaxed">{guide.intro}</p>`, `<p className="text-muted-foreground leading-relaxed">{guide.intro}</p>\n            <UpdatedDate path={guide.path} className="mt-3 text-sm text-muted-foreground" />`],
]);
patch("src/pages/SeoPillar.tsx", [
  [`import { PageMeta }`, imp + `import { isDatedArticle } from "@/lib/contentDates.mjs";\nimport { PageMeta }`],
  [`<p className="text-muted-foreground leading-relaxed">{pillar.intro}</p>`, `<p className="text-muted-foreground leading-relaxed">{pillar.intro}</p>\n            {isDatedArticle(pillar.path) && <UpdatedDate path={pillar.path} className="mt-3 text-sm text-muted-foreground" />}`],
]);
patch("src/components/seo/PageMeta.tsx", [
  [`import { buildHreflangAlternates } from '@/lib/hreflang';`, `import { buildHreflangAlternates } from '@/lib/hreflang';\nimport { isDatedArticle } from '@/lib/contentDates.mjs';`],
  [`    updateMeta('article:author', 'LadhaQuest', true);`, `    updateMeta('article:author', 'LadhaQuest', true);\n    if (!isDatedArticle(window.location.pathname.replace(/\\/+$/, ''))) {\n      document.querySelectorAll('meta[property="article:published_time"], meta[property="article:modified_time"]').forEach((el) => el.remove());\n    }`],
]);
