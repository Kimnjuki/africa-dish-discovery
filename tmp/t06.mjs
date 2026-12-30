import { patch } from "./patch.mjs";
const imp = `import { RelatedLinks } from "@/components/seo/RelatedLinks";\nimport Footer from "@/components/Footer";`;
const F = [`import Footer from "@/components/Footer";`, imp];
patch("src/lib/collectionLinks.mjs", [["count = 4", "count = 3"]]);
patch("src/pages/BlogArticle.tsx", [F,
  [`import { seoTitle } from "@/lib/seoTitle.mjs";`, `import { seoTitle } from "@/lib/seoTitle.mjs";\nimport { moreBlogPosts } from "@/lib/relatedLinks.mjs";`],
  [`  // Get related posts
  const relatedPosts = blogPosts
    .filter((p) => p.id !== post.id && p.category === post.category)
    .slice(0, 3);`, `  const relatedPosts = moreBlogPosts(blogPosts, post.slug);`],
  [`            <AdSenseSlot`, `            <RelatedLinks path={\`/blog/\${post.slug}\`} />\n\n            <AdSenseSlot`],
]);
patch("src/pages/AcademyLesson.tsx", [F,
  [`import { ACADEMY_LESSONS, getAcademyLesson }`, `import { getAcademyLesson }`],
  [`import { nextInRotation, seoTitle } from "@/lib/seoTitle.mjs";`, `import { seoTitle } from "@/lib/seoTitle.mjs";\nimport { lessonNeighbours } from "@/lib/relatedLinks.mjs";`],
  [`        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">More lessons</h2>
          <ul className="space-y-2">
            {nextInRotation(ACADEMY_LESSONS, ACADEMY_LESSONS.indexOf(lesson), 3).map((l) => (
              <li key={l.slug}>
                <Link to={\`/academy/\${l.slug}\`} className="text-primary hover:underline">
                  {l.title}`, `        <RelatedLinks path={\`/academy/\${lesson.slug}\`} />
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">More lessons</h2>
          <ul className="space-y-2">
            {lessonNeighbours(lesson.slug).map((l) => (
              <li key={l.href}>
                <Link to={l.href} className="text-primary hover:underline">
                  {l.label}`],
]);
patch("src/pages/CollectionPage.tsx", [F, [`            <section className="mt-10">`, `            <RelatedLinks path={\`/collections/\${slug}\`} />\n            <section className="mt-10">`]]);
patch("src/pages/SeasonalCollections.tsx", [F, [`        <section className="mt-10">`, `        <RelatedLinks path={\`/collections/\${collection!.slug}\`} />\n        <section className="mt-10">`]]);
patch("src/pages/CountryRecipes.tsx", [F, [`        )}\n      </main>`, `        )}\n        <RelatedLinks path={\`/country/\${canonicalSlug}\`} />\n      </main>`]]);
patch("src/pages/RecipeDetail.tsx", [F, [`                  {related.length > 0 && (`, `                  <RelatedLinks path={\`/recipe/\${publicSlug || slug}\`} className="" />\n\n                  {related.length > 0 && (`]]);
patch("src/pages/CountriesIndex.tsx", [F, [`        <HubSeoContent path="/countries" hideHeading />`, `        <RelatedLinks path="/countries" className="my-10" />\n        <HubSeoContent path="/countries" hideHeading />`]]);
patch("src/pages/RecipeIndex.tsx", [F, [`            </section>\n          </div>\n        </div>\n      </main>`, `            </section>\n            <RelatedLinks path="/recipe-index" />\n          </div>\n        </div>\n      </main>`]]);
patch("src/pages/SeoPillar.tsx", [F, [`          </section>\n        </div>\n      </main>`, `          </section>\n          <RelatedLinks path={pillar.path} className="mb-8" />\n        </div>\n      </main>`]]);

patch("scripts/prerender-seo.mjs", [
  [`import { loadTs }`, `import { RELATED_LINKS_HEADING, lessonNeighbours, moreBlogPosts, relatedLinks } from "../src/lib/relatedLinks.mjs";\nimport { loadTs }`],
  [`/** Topic hubs written as articles`, `function relatedLinksHtml(path) {
  return moreLinksHtml(RELATED_LINKS_HEADING, relatedLinks(path));
}

/** Topic hubs written as articles`],
  [`    \${faqBlock}
    \${linkBlock}`, `    \${faqBlock}
    \${linkBlock}
    \${relatedLinksHtml(\`/recipe/\${publicSlug}\`)}`],
  [`function richGuideMain({ h1, intro, directAnswer, sections, faqs, links, canonical, table, recipeLinks }) {`, `function richGuideMain({ h1, intro, directAnswer, sections, faqs, links, canonical, table, recipeLinks, path }) {`],
  [`          \${linkHtml}\n        </main>`, `          \${linkHtml}\n          \${relatedLinksHtml(path)}\n        </main>`],
  [`      recipeLinks: pillarFeaturedRecipeLinks.get(key) || [],\n      canonical,`, `      recipeLinks: pillarFeaturedRecipeLinks.get(key) || [],\n      canonical,\n      path: key,`],
  [`function publishBlogPost(post, morePosts = []) {`, `function publishBlogPost(post, morePosts = []) {`],
  [`            <p><a href="/recipe-index">Browse recipes</a>`, `            \${relatedLinksHtml(\`/blog/\${post.slug}\`)}\n            <p><a href="/recipe-index">Browse recipes</a>`],
  [`publishBlogPost(post, nextInRotation(blogPosts, i, 4))`, `publishBlogPost(post, moreBlogPosts(blogPosts, post.slug))`],
  [`}, nextInRotation(blogPosts, postIndex, 4));`, `}, moreBlogPosts(blogPosts, post.slug));`],
  [`for (const [postIndex, post] of blogPosts.entries()) {`, `for (const post of blogPosts) {`],
  [`blogPosts.forEach((post, i) =>`, `blogPosts.forEach((post) =>`],
  [`for (const [lessonIndex, lesson] of lessons.entries()) {`, `for (const lesson of lessons) {`],
  [`\${moreLinksHtml("More lessons", nextInRotation(lessons, lessonIndex, 3).map((l) => ({ href: \`/academy/\${l.slug}\`, label: l.title })))}`, `\${relatedLinksHtml(\`/academy/\${lesson.slug}\`)}\n            \${moreLinksHtml("More lessons", lessonNeighbours(lesson.slug))}`],
  [`            <li><a href="/blog">Food blog</a></li>\n          </ul>\n        </main>`, `            <li><a href="/blog">Food blog</a></li>\n          </ul>\n          \${relatedLinksHtml(\`/country/\${slug}\`)}\n        </main>`],
  [`          <ul>\${countryIndexLinks}</ul>`, `          <ul>\${countryIndexLinks}</ul>\n          \${relatedLinksHtml("/countries")}`],
  [`          <ul>\${recipeIndexLinks}</ul>`, `          <ul>\${recipeIndexLinks}</ul>\n          \${relatedLinksHtml("/recipe-index")}`],
  [`\${moreLinksHtml("More collections", moreCollections(slug))}`, `\${relatedLinksHtml(\`/collections/\${slug}\`)}\n          \${moreLinksHtml("More collections", moreCollections(slug))}`],
  [`\${moreLinksHtml("More collections", moreCollections(col.slug))}`, `\${relatedLinksHtml(\`/collections/\${col.slug}\`)}\n          \${moreLinksHtml("More collections", moreCollections(col.slug))}`],
]);
