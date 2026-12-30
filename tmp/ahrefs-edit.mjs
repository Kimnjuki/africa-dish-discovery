import { readFileSync, writeFileSync } from "node:fs";
const edit = (file, pairs) => {
  let src = readFileSync(file, "utf8"); const crlf = src.includes("\r\n"); src = src.replace(/\r\n/g, "\n");
  for (const [a, b, all] of pairs) { const n = src.split(a).length - 1; if (!n || (n > 1 && !all)) throw new Error(`${file}: ${n} matches for ${a.slice(0, 80)}`); src = src.split(a).join(b); }
  writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src); console.log("edited", file, pairs.length);
};

edit("src/lib/seoTitle.mjs", [[`const clean = String(name || "").replace(/\\s+/g, " ").trim();`, `const clean = String(name || "").replace(/\\s+/g, " ").replace(/\\s*\\|\\s*LadhaQuest\\s*$/i, "").trim();`]]);

writeFileSync("src/lib/recipeModifiedDate.mjs", `/**
 * When the text shared by every recipe page last changed: the "Cultural context" section was added on this date.
 * Move it forward only when the visible recipe text changes, not for layout, links or schema.
 */
export const RECIPE_PAGE_TEXT_REVISED = "2026-12-27T22:14:37.000Z";

/**
 * The later of the recipe's own edit and the last change to the shared page text.
 *
 * @param {{ updated_at?: string | null, created_at?: string | null }} recipe
 * @returns {string}
 */
export function recipeModifiedDate(recipe) {
  const own = recipe?.updated_at || recipe?.created_at || "";
  return Date.parse(own) > Date.parse(RECIPE_PAGE_TEXT_REVISED) ? own : RECIPE_PAGE_TEXT_REVISED;
}
`);

writeFileSync("src/lib/collectionLinks.mjs", `import { nextInRotation } from "./seoTitle.mjs";

/** Every public collection, in the order the collections hub lists them. */
export const COLLECTION_LINKS = [
  ["ramadan-iftar", "Ramadan iftar ideas"],
  ["eid-celebration", "Eid celebration table"],
  ["christmas-african-feast", "Christmas African feast"],
  ["independence-day-cookout", "Independence Day cookout"],
  ["back-to-school-meal-prep", "Back-to-school meal prep"],
  ["cook-with-millet-fonio-sorghum", "Cook with millet, fonio, and sorghum"],
  ["dishes-with-no-chilli", "Dishes with no chilli"],
  ["recipes-from-the-sahel", "Recipes from the Sahel"],
  ["street-food-you-can-make-at-home", "Street food you can make at home"],
  ["one-pot-dinners-under-30-minutes", "One-pot dinners under 30 minutes"],
].map(([slug, label]) => ({ slug, label, href: \`/collections/\${slug}\` }));

/**
 * @param {string} slug
 * @param {number} [count]
 */
export function moreCollections(slug, count = 4) {
  return nextInRotation(COLLECTION_LINKS, COLLECTION_LINKS.findIndex((c) => c.slug === slug), count);
}
`);

const oldExtra = readFileSync("scripts/prerender-seo.mjs", "utf8").replace(/\r\n/g, "\n").match(/function extraCollectionLinks\(\) \{[\s\S]*?\n\}\n/)[0];
edit("scripts/prerender-seo.mjs", [
  [`import { collectionSeoDescription } from "../src/lib/collectionSeo.mjs";`, `import { collectionSeoDescription } from "../src/lib/collectionSeo.mjs";\nimport { COLLECTION_LINKS, moreCollections } from "../src/lib/collectionLinks.mjs";\nimport { nextInRotation, seoTitle } from "../src/lib/seoTitle.mjs";\nimport { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";`],
  [`function injectJsonLd(html, data) {`, `/** Article node for pages that are read as articles. Dates are left out when we do not know them. */
function articleSchema({ headline, description, url, image, published, modified, section }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: String(headline || "").slice(0, 110),
    description,
    image: image || \`\${site}/og-image.jpg\`,
    ...(published ? { datePublished: published } : {}),
    dateModified: modified || SEO_DATE,
    ...(section ? { articleSection: section } : {}),
    author: { "@type": "Organization", name: "LadhaQuest", url: site },
    publisher: {
      "@type": "Organization",
      name: "LadhaQuest",
      url: site,
      logo: { "@type": "ImageObject", url: \`\${site}/pwa-512x512.png\` },
    },
    mainEntityOfPage: url,
    url,
  };
}

/** Links to neighbouring pages of the same kind. */
function moreLinksHtml(heading, links) {
  if (!links.length) return "";
  return \`<h2>\${escapeHtml(heading)}</h2>
          <ul>\${links.map((l) => \`<li><a href="\${escapeHtml(l.href)}">\${escapeHtml(l.label)}</a></li>\`).join("")}</ul>\`;
}

/** Topic hubs written as articles, not recipe listings. */
const ARTICLE_PILLARS = new Set(["/african-breakfast-recipes", "/african-staple-foods"]);

function injectJsonLd(html, data) {`],
  [`    dateModified: recipe.updated_at || recipe.created_at || undefined,`, `    dateModified: recipeModifiedDate(recipe),`],
  [`    faqSchema
      ? \`<script type="application/ld+json">\${JSON.stringify(faqSchema)}</script>\``, `    \`<script type="application/ld+json" id="article-schema">\${JSON.stringify(
      articleSchema({
        headline: title,
        description,
        url: canonical,
        image: images.length ? images : undefined,
        published: recipe.created_at,
        modified: recipeModifiedDate(recipe),
        section: recipe.country ? \`\${recipe.country} recipes\` : "Recipes",
      })
    )}</script>\`,
    faqSchema
      ? \`<script type="application/ld+json">\${JSON.stringify(faqSchema)}</script>\``],
  [`              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>`, `              <li><a href="/contact">Contact</a></li>
              <li><a href="/corrections">Corrections</a></li>
            </ul>
          </nav>`],
  [`function shellPage(html, { title, description, canonical, h1, path }) {`, `function shellPage(html, { title, description, canonical, h1, path, article = false }) {`],
  [`      isPartOf: { "@type": "WebSite", name: "LadhaQuest", url: site },
    });
  }
  return out;`, `      isPartOf: { "@type": "WebSite", name: "LadhaQuest", url: site },
    });
    if (article) out = injectJsonLd(out, articleSchema({ headline: h1, description, url: canonical }));
  }
  return out;`],
  [oldExtra + "\n", ""],
  [`function publishBlogPost(post) {
  let title = \`\${post.title} | LadhaQuest\`;
  if (title.length > 60) title = \`\${String(post.title || "").slice(0, 48).trim()} | LadhaQuest\`;`, `function publishBlogPost(post, morePosts = []) {
  const title = seoTitle(post.title);`],
  [`            <p><a href="/recipe-index">Browse recipes</a> · <a href="/countries">Country food guides</a></p>
          </article>`, `            <p><a href="/recipe-index">Browse recipes</a> · <a href="/countries">Country food guides</a></p>
            \${moreLinksHtml("More from the blog", morePosts.map((p) => ({ href: \`/blog/\${p.slug}\`, label: p.title || p.slug })))}
          </article>`],
  [`  for (const post of blogPosts) publishBlogPost(post);
  publishHtml(`, `  blogPosts.forEach((post, i) => publishBlogPost(post, nextInRotation(blogPosts, i, 4)));
  publishHtml(`],
  [`  for (const lesson of lessons) {
    const related`, `  for (const [lessonIndex, lesson] of lessons.entries()) {
    const related`],
  ["      title: `${lesson.title} | Academy | LadhaQuest`,\n", "      title: seoTitle(lesson.title, \"Academy\"),\n"],
  [`              \${related}
            </ul>
          </article>`, `              \${related}
            </ul>
            \${moreLinksHtml("More lessons", nextInRotation(lessons, lessonIndex, 3).map((l) => ({ href: \`/academy/\${l.slug}\`, label: l.title })))}
          </article>`],
  [`      path: \`/academy/\${lesson.slug}\`,
    });`, `      path: \`/academy/\${lesson.slug}\`,
      article: true,
    });`],
  [`  const collections = extraCollectionLinks();\n`, ``],
  [`          <ul>\${collections
            .map(([slug, title]) => \`<li><a href="/collections/\${escapeHtml(slug)}">\${escapeHtml(title)}</a></li>\`)`, `          <ul>\${COLLECTION_LINKS
            .map((c) => \`<li><a href="\${escapeHtml(c.href)}">\${escapeHtml(c.label)}</a></li>\`)`],
  [`      canonical: \`\${site}\${guide.path}\`,
      h1: guide.h1,
      path: guide.path,`, `      canonical: \`\${site}\${guide.path}\`,
      h1: guide.h1,
      path: guide.path,
      article: true,`],
  [`    for (const recipe of recipes) {
      if (!recipe.slug) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      if (recipe.slug.endsWith("-egypt-mina")) continue;`, `    /** Same-country recipes by name, so each page links on to the next ones instead of always the same six. */
    const byCountry = new Map();
    for (const r of catalog) {
      const countryKey = r.country.toLowerCase();
      byCountry.set(countryKey, [...(byCountry.get(countryKey) || []), r]);
    }
    for (const list of byCountry.values()) list.sort((a, b) => a.name.localeCompare(b.name));
    for (const recipe of recipes) {
      if (!recipe.slug) continue;
      const publicSlug = canonicalRecipeSlug(recipe.slug);
      if (recipe.slug.endsWith("-egypt-mina")) continue;`],
  [`      const related = catalog
        .filter(
          (r) =>
            r.slug !== publicSlug &&
            String(r.country || "").toLowerCase() === String(recipe.country || "").toLowerCase()
        )
        .slice(0, 6);`, `      const neighbours = byCountry.get(String(recipe.country || "").trim().toLowerCase()) || [];
      const related = nextInRotation(neighbours, neighbours.findIndex((r) => r.slug === publicSlug), 6);`],
  ["            title: `${title} | Collections | LadhaQuest`,\n            description: collectionSeoDescription(slug, description),", "            title: seoTitle(title, \"Collections\"),\n            description: collectionSeoDescription(slug, description),"],
  ["                title: `${title} | Collections | LadhaQuest`,", "                title: seoTitle(title, \"Collections\"),"],
  [`          <p><a href="/collections">All seasonal collections</a></p>`, `          <p><a href="/collections">All seasonal collections</a></p>
          \${moreLinksHtml("More collections", moreCollections(slug))}`],
  [`          <p><a href="/collections">All collections</a> · <a href="/recipe-index">Recipe index</a></p>`, `          <p><a href="/collections">All collections</a> · <a href="/recipe-index">Recipe index</a></p>
          \${moreLinksHtml("More collections", moreCollections(col.slug))}`],
]);
// Both places that build topic hubs.
{ const f = "scripts/prerender-seo.mjs"; let s = readFileSync(f, "utf8"); let n = 0; s = s.replace(/^( +)path: pillar\.path,(\r?\n)/gm, (m, i, nl) => { n++; return `${m}${i}article: ARTICLE_PILLARS.has(pillar.path),${nl}`; }); if (n !== 2) throw new Error("pillars " + n); writeFileSync(f, s); }

edit("scripts/generate-sitemaps.mjs", [[`      lastmod: r.updated_at || r.created_at,
      changefreq: "weekly",
      priority: "0.8",`, `      lastmod: recipeModifiedDate(r),
      changefreq: "weekly",
      priority: "0.8",`]]);
{ const f = "scripts/generate-sitemaps.mjs"; let s = readFileSync(f, "utf8"); const m = s.match(/^import .*canonicalRecipeSlug.*$/m) || s.match(/^import .* from "\.\.\/src\/lib\/[^"]+";\r?$/m); if (!m) throw new Error("sitemap import"); s = s.replace(m[0], `import { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";\n${m[0]}`); writeFileSync(f, s); console.log("import before:", m[0]); }

edit("scripts/apply-bing-seo.mjs", [
  [`          \${body}
          <p><a href="/best">All LadhaQuest rankings</a>`, `          \${body}
          <h2>More rankings</h2>
          <ul>\${BEST_LISTS.filter((other) => other.path !== list.path)
            .map((other) => \`<li><a href="\${other.path}">\${escapeHtml(other.h1)}</a></li>\`)
            .join("")}</ul>
          <p><a href="/best">All LadhaQuest rankings</a>`],
]);

edit("src/pages/BestRankings.tsx", [[`        <p className="mt-10 text-sm text-muted-foreground">
          <Link to="/atlas"`, `        {list && (
          <section className="mt-10">
            <h2 className="mb-3 text-lg font-semibold">More rankings</h2>
            <ul className="space-y-2">
              {BEST_LISTS.filter((other) => other.path !== list.path).map((other) => (
                <li key={other.path}>
                  <Link to={other.path} className="text-primary hover:underline">
                    {other.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-10 text-sm text-muted-foreground">
          <Link to="/atlas"`]]);

const D = { uk: "UK", canada: "Canada", australia: "Australia", germany: "Germany", sweden: "Sweden" };
{ const f = "src/lib/seoPillars.mjs"; let s = readFileSync(f, "utf8"); const nl = s.includes("\r\n") ? "\r\n" : "\n"; s = s.replace(/\r\n/g, "\n");
  for (const k of Object.keys(D)) { const start = s.indexOf(`    path: "/african-recipes-${k}",`); const rp = s.indexOf("    relatedPillars: [\n", start); const end = s.indexOf("    ],\n", rp); if (start < 0 || rp < 0 || end < 0) throw new Error(k);
    const add = Object.keys(D).filter((o) => o !== k).map((o) => `      { href: "/african-recipes-${o}", label: "${D[o]} diaspora kitchen" },\n`).join(""); s = s.slice(0, end) + add + s.slice(end); }
  writeFileSync(f, s.replace(/\n/g, nl)); console.log("edited", f); }

edit("src/pages/AcademyLesson.tsx", [
  [`import { getAcademyLesson } from "@/data/academyLessons";`, `import { ACADEMY_LESSONS, getAcademyLesson } from "@/data/academyLessons";\nimport { nextInRotation, seoTitle } from "@/lib/seoTitle.mjs";`],
  ["title={`${lesson.title} | Academy | LadhaQuest`}", "title={seoTitle(lesson.title, \"Academy\")}"],
  [`            ))}
          </ul>
        </section>`, `            ))}
          </ul>
        </section>
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">More lessons</h2>
          <ul className="space-y-2">
            {nextInRotation(ACADEMY_LESSONS, ACADEMY_LESSONS.indexOf(lesson), 3).map((l) => (
              <li key={l.slug}>
                <Link to={\`/academy/\${l.slug}\`} className="text-primary hover:underline">
                  {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>`],
]);
edit("src/pages/BlogArticle.tsx", [["title={`${post.title} | LadhaQuest`}", "title={seoTitle(post.title)}"]]);
{ const f = "src/pages/BlogArticle.tsx"; let s = readFileSync(f, "utf8"); s = s.replace(/^import \{ PageMeta \}.*$/m, (m) => `${m.trimEnd()}\nimport { seoTitle } from "@/lib/seoTitle.mjs";`); if (!s.includes("seoTitle.mjs")) throw new Error("blog import"); writeFileSync(f, s); }
const more = (slugExpr) => `
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">More collections</h2>
          <ul className="space-y-2">
            {moreCollections(${slugExpr}).map((c) => (
              <li key={c.slug}>
                <Link to={c.href} className="text-primary hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>`;
edit("src/pages/SeasonalCollections.tsx", [
  [`import { PageMeta } from "@/components/seo/PageMeta";`, `import { PageMeta } from "@/components/seo/PageMeta";\nimport { moreCollections } from "@/lib/collectionLinks.mjs";\nimport { seoTitle } from "@/lib/seoTitle.mjs";`],
  ["title={`${collection!.title} | Collections | LadhaQuest`}", "title={seoTitle(collection!.title, \"Collections\")}"],
  [`                {l.label}
              </Link>
            </li>
          ))}
        </ul>`, `                {l.label}
              </Link>
            </li>
          ))}
        </ul>` + more("collection!.slug")],
]);
edit("src/pages/CollectionPage.tsx", [
  [`import { collectionSeoDescription } from "@/lib/collectionSeo.mjs";`, `import { collectionSeoDescription } from "@/lib/collectionSeo.mjs";\nimport { moreCollections } from "@/lib/collectionLinks.mjs";\nimport { seoTitle } from "@/lib/seoTitle.mjs";`],
  [`<PageMeta title={title}`, `<PageMeta title={seoTitle(title, "Collections")}`],
  [`              ))}
            </ul>
          </>`, `              ))}
            </ul>` + more(`slug || ""`).replace(/\n/g, "\n    ") + `
          </>`],
]);
edit("src/components/seo/RecipeSchema.tsx", [
  [`dateModified: recipe.updated_at || recipe.created_at || undefined,`, `dateModified: recipeModifiedDate(recipe),`],
  [`import { ingredientToText } from "@/lib/recipeUnits";`, `import { recipeModifiedDate } from "@/lib/recipeModifiedDate.mjs";\nimport { ingredientToText } from "@/lib/recipeUnits";`],
]);

edit("src/components/seo/RecipeSchema.tsx", [[`  }, [recipe, authorName, authorUrl, rating, siteOrigin]);
`, `  }, [recipe, authorName, authorUrl, rating, siteOrigin]);

  // The prerendered Article node describes this recipe only, so drop it on the way to another page.
  const pageSlug = recipe.slug;
  useEffect(() => () => document.getElementById("article-schema")?.remove(), [pageSlug]);
`]]);
edit("src/pages/RecipeDetail.tsx", [[`          ? supabase
              .from("recipes")
              .select("id,name,slug,country,image_url,category")
              .eq("country", rec.country)
              .neq("id", rec.id)
              // Same gate as applyPublicRecipeGate, whose generic is too deep for tsc here.
              .match({ status: "published", noindex: false })
              .limit(6)
`, `          ? // By name after this one, so each recipe leads on to the next, not always the same six.
            sameCountryRecipes(rec.country, rec.id).gt("name", rec.name).limit(RELATED_COUNT)
`], [`      const relatedRows = relatedRes.data || [];
`, `      let relatedRows = relatedRes.data || [];
      if (rec?.country && relatedRows.length < RELATED_COUNT) {
        // Near the end of the alphabet: carry on from the start.
        const { data: first } = await sameCountryRecipes(rec.country, rec.id).limit(RELATED_COUNT);
        if (cancelled) return;
        const have = new Set(relatedRows.map((r) => r.id));
        relatedRows = [...relatedRows, ...(first || []).filter((r) => !have.has(r.id))].slice(0, RELATED_COUNT);
      }
`]]);
{ const f = "src/pages/RecipeDetail.tsx"; let s = readFileSync(f, "utf8"); const nl = s.includes("\r\n") ? "\r\n" : "\n"; const m = s.match(/^const RecipeDetail\b.*$|^export default function RecipeDetail\b.*$|^function RecipeDetail\b.*$/m); if (!m) throw new Error("component");
  s = s.replace(m[0], () => `const RELATED_COUNT = 6;

/** Public recipes from one country, by name. */
const sameCountryRecipes = (country: string, exceptId: string) =>
  supabase
    .from("recipes")
    .select("id,name,slug,country,image_url,category")
    .eq("country", country)
    .neq("id", exceptId)
    // Same gate as applyPublicRecipeGate, whose generic is too deep for tsc here.
    .match({ status: "published", noindex: false })
    .order("name");

`.replace(/\n/g, nl) + m[0]); writeFileSync(f, s); }