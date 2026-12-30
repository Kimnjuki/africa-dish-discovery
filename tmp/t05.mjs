import { patch } from "./patch.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const old = readFileSync("src/lib/seoTitle.mjs", "utf8").replace(/\r\n/g, "\n");
writeFileSync("src/lib/seoTitle.mjs", `/** Search results cut titles off at about 60 characters. */
export const SEO_TITLE_MAX = 60;

const SITE_SUFFIX = "LadhaQuest";
const tidy = (s) => String(s || "").replace(/\\s+/g, " ").trim();

function cutAtWord(text) {
  const sliced = text.slice(0, SEO_TITLE_MAX + 1);
  const space = sliced.lastIndexOf(" ");
  let out = space > 0 ? sliced.slice(0, space) : text.slice(0, SEO_TITLE_MAX);
  for (let prev = ""; prev !== out; ) {
    prev = out;
    out = out
      .replace(/[\\s,:;.!?&|/(\\u2013\\u2014-]+$/, "")
      .replace(/\\s+(and|or|with|the|a|an|to|for|of|in|on|from)$/i, "");
  }
  return out;
}

/**
 * Page title shared by the prerendered shells and the app.
 * Order: the hand-written title, "Name | LadhaQuest", the name alone, then the name cut between words.
 *
 * @param {string} name
 * @param {string|null} [custom] Hand-written title of at most 60 characters.
 * @returns {string}
 */
export function seoTitle(name, custom = "") {
  const own = tidy(custom);
  if (own && own.length <= SEO_TITLE_MAX) return own;
  const clean = tidy(own || name).replace(/\\s*\\|\\s*LadhaQuest\\s*$/i, "").trim();
  if (!clean) return SITE_SUFFIX;
  const branded = \`\${clean} | \${SITE_SUFFIX}\`;
  if (branded.length <= SEO_TITLE_MAX) return branded;
  if (clean.length <= SEO_TITLE_MAX) return clean;
  return cutAtWord(clean);
}

` + old.slice(old.indexOf("/**\n * The next")));

const field = `  /** Optional hand-written search title, at most 60 characters. */\n  seoTitle?: string;`;
patch("src/data/blogPosts.ts", [
  ["  title: string;", `  title: string;\n${field}`],
  [`    slug: "authentic-jollof-rice-recipe",`, `    seoTitle: "How to Make Authentic Jollof Rice | LadhaQuest",\n    slug: "authentic-jollof-rice-recipe",`],
  [`    slug: "senegalese-thieboudienne-recipe",`, `    seoTitle: "Senegalese Thieboudienne: Rice and Fish Dish | LadhaQuest",\n    slug: "senegalese-thieboudienne-recipe",`],
  [`    slug: "congolese-moambe-chicken-recipe",`, `    seoTitle: "Congolese Moambe Chicken in Palm Butter | LadhaQuest",\n    slug: "congolese-moambe-chicken-recipe",`],
]);
patch("src/data/academyLessons.ts", [["  title: string;", `  title: string;\n${field}`]]);
patch("src/data/seasonalCollections.ts", [
  ["  title: string;", `  title: string;\n${field}`],
  [`    title: "Back-to-school meal prep",`, `    title: "Back-to-school meal prep",\n    seoTitle: "Back-to-School African Meal Prep | LadhaQuest",`],
]);
patch("src/lib/collectionSeo.mjs", [[`/**
 * @param {string} slug`, `/**
 * Hand-written title for a collection stored in the database.
 * @param {string} slug
 * @param {string|null} [stored]
 * @returns {string}
 */
export function collectionSeoTitle(slug, stored = "") {
  if (stored) return stored;
  const mapped = COLLECTION_SEO[slug]?.title;
  return mapped ? \`\${mapped} | LadhaQuest\` : "";
}

/**
 * @param {string} slug`]]);
patch("src/pages/BlogArticle.tsx", [["seoTitle(post.title)", "seoTitle(post.title, post.seoTitle)"]]);
patch("src/pages/AcademyLesson.tsx", [[`seoTitle(lesson.title, "Academy")`, "seoTitle(lesson.title, lesson.seoTitle)"]]);
patch("src/pages/SeasonalCollections.tsx", [[`seoTitle(collection!.title, "Collections")`, "seoTitle(collection!.title, collection!.seoTitle)"]]);
patch("src/pages/CollectionPage.tsx", [
  [`seoTitle(title, "Collections")`, "seoTitle(collection.title, collectionSeoTitle(slug, collection.seo_title))"],
  [`  const title = collection?.seo_title || collection?.title || "Collection";\n`, ""],
  [/import \{ collectionSeoDescription \}/, "import { collectionSeoDescription, collectionSeoTitle }"],
]);
writeFileSync("scripts/lib-load-ts.mjs", `/** Loads a self-contained TypeScript data module from a build script. */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export async function loadTs(file) {
  const { outputText } = ts.transpileModule(readFileSync(resolve(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(\`data:text/javascript;base64,\${Buffer.from(outputText).toString("base64")}\`);
}
`);
patch("scripts/prerender-seo.mjs", [
  [`import { collectionSeoDescription } from "../src/lib/collectionSeo.mjs";`, `import { collectionSeoDescription, collectionSeoTitle } from "../src/lib/collectionSeo.mjs";\nimport { loadTs } from "./lib-load-ts.mjs";`],
  [/function readStaticBlog\(\) \{[\s\S]*?\n\}\n\nfunction readAcademyLessons\(\) \{[\s\S]*?\n\}\n/, `const { blogPosts: STATIC_BLOG_POSTS } = await loadTs("src/data/blogPosts.ts");
const { ACADEMY_LESSONS } = await loadTs("src/data/academyLessons.ts");
const { SEASONAL_COLLECTIONS } = await loadTs("src/data/seasonalCollections.ts");

function readStaticBlog() {
  return STATIC_BLOG_POSTS.map((post) => ({
    slug: post.slug,
    title: post.title,
    seoTitle: post.seoTitle,
    excerpt: post.excerpt || "",
    content: post.content || post.excerpt || "",
    publishedAt: post.publishedAt || SEO_DATE,
    updatedAt: post.publishedAt || SEO_DATE,
    author: post.author || "LadhaQuest Team",
  }));
}

function readAcademyLessons() {
  return ACADEMY_LESSONS.map((l) => ({ slug: l.slug, title: l.title, seoTitle: l.seoTitle, summary: l.summary || l.title, body: l.body, related: l.relatedPaths }));
}
`],
  ["const title = seoTitle(post.title);", "const title = seoTitle(post.title, post.seoTitle);"],
  [`seoTitle(lesson.title, "Academy")`, "seoTitle(lesson.title, lesson.seoTitle)"],
  [/    const collectionSrc = [\s\S]*?const collectionTitles = [^\n]*\n/, ""],
  [/    const seasonalSrc = [\s\S]*?const recipeSlugs = [^\n]*\n/, `    for (const { slug, title, seoTitle: customTitle, description, recipeSlugs: slugs } of SEASONAL_COLLECTIONS) {
      const recipeSlugs = slugs.map((s) => canonicalRecipeSlug(s));
`],
  [`seoTitle(title, "Collections"),\n            description: collectionSeoDescription`, `seoTitle(title, customTitle),\n            description: collectionSeoDescription`],
  [`title: seoTitle(title, "Collections"),`, `title: seoTitle(col.title || col.slug, collectionSeoTitle(col.slug, col.seo_title)),`],
]);
