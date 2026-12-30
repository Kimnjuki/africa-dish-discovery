import { writeFileSync } from "node:fs";
import { patch } from "./patch.mjs";
writeFileSync("src/lib/articleSchema.mjs", `/** Article JSON-LD shared by the prerendered shells and the app. Dates are left out when unknown. */
import { schemaDates } from "./contentDates.mjs";

const SITE = "https://www.ladhaquest.com";
export const ARTICLE_SCHEMA_ID = "article-schema";

const absolute = (url) => (!url || /placeholder\\.svg$/.test(url) ? \`\${SITE}/og-image.jpg\` : url.startsWith("/") ? SITE + url : url);

/** Cuts at a word boundary. */
function headlineText(value, max = 110) {
  const text = String(value || "").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  return cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : max).replace(/[\\s,;:–—-]+$/, "");
}

/**
 * @param {{ type?: string, headline: string, description?: string, url: string, image?: string|string[]|null,
 *   author?: string|null, published?: string|null, modified?: string|null, section?: string, keywords?: string }} a
 */
export function articleSchema({ type = "Article", headline, description, url, image, author, published, modified, section, keywords }) {
  const name = String(author || "").trim();
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": \`\${url}#article\`,
    headline: headlineText(headline),
    ...(description ? { description } : {}),
    image: Array.isArray(image) && image.length ? image : absolute(typeof image === "string" ? image : ""),
    ...schemaDates({ datePublished: published, dateModified: modified }),
    ...(section ? { articleSection: section } : {}),
    ...(keywords ? { keywords } : {}),
    author: !name
      ? { "@type": "Organization", name: "LadhaQuest", url: SITE }
      : /ladhaquest|team|editorial/i.test(name)
        ? { "@type": "Organization", name, url: SITE }
        : { "@type": "Person", name },
    publisher: {
      "@type": "Organization",
      name: "LadhaQuest",
      url: SITE,
      logo: { "@type": "ImageObject", url: \`\${SITE}/pwa-512x512.png\` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
  };
}

export function blogSchema(post, dates) {
  return articleSchema({
    type: "BlogPosting",
    headline: post.title,
    description: post.excerpt || post.title,
    url: \`\${SITE}/blog/\${post.slug}\`,
    image: post.image,
    author: post.author,
    published: dates?.datePublished || post.publishedAt,
    modified: dates?.dateModified || post.updatedAt || post.publishedAt,
    section: post.category,
    keywords: post.tags?.join(", "),
  });
}
`);
writeFileSync("src/components/seo/ArticleSchema.tsx", `import { useEffect } from "react";
import { useContentDates } from "@/hooks/useContentDates";
import { ARTICLE_SCHEMA_ID, articleSchema } from "@/lib/articleSchema.mjs";

/** Replaces the shell's Article node, so each page has exactly one. */
export function JsonLdArticle({ schema, pending }: { schema: object; pending: boolean }) {
  const json = JSON.stringify(schema);
  useEffect(() => {
    if (pending) return;
    document.getElementById(ARTICLE_SCHEMA_ID)?.remove();
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.id = ARTICLE_SCHEMA_ID;
    tag.text = json;
    document.head.appendChild(tag);
    return () => tag.remove();
  }, [json, pending]);
  return null;
}

export function ArticleSchema({ path, headline, description }: { path: string; headline: string; description: string }) {
  const { dates, pending } = useContentDates(path);
  return (
    <JsonLdArticle
      pending={pending}
      schema={articleSchema({
        headline,
        description,
        url: \`https://www.ladhaquest.com\${path}\`,
        published: dates?.datePublished,
        modified: dates?.dateModified,
      })}
    />
  );
}
`);
writeFileSync("src/components/blog/BlogSchema.tsx", `import { BlogPost } from '@/data/blogPosts';
import { JsonLdArticle } from '@/components/seo/ArticleSchema';
import { useContentDates } from '@/hooks/useContentDates';
import { blogSchema } from '@/lib/articleSchema.mjs';

interface BlogSchemaProps {
  post: BlogPost;
}

export const BlogSchema = ({ post }: BlogSchemaProps) => {
  const { dates, pending } = useContentDates(\`/blog/\${post.slug}\`);
  return <JsonLdArticle schema={blogSchema(post, dates)} pending={pending} />;
};
`);
patch("scripts/prerender-seo.mjs", [
  [`import { loadTs }`, `import { ARTICLE_SCHEMA_ID, articleSchema, blogSchema } from "../src/lib/articleSchema.mjs";\nimport { loadTs }`],
  [/\/\*\* Article node for pages[\s\S]*?\n}\n\n/, ``],
  [`function injectJsonLd(html, data) {\n  return html.replace(\n    "</head>",\n    \`<script type="application/ld+json">\${JSON.stringify(data)}</script>\\n</head>\`\n  );`, `function injectJsonLd(html, data, id = "") {\n  return html.replace(\n    "</head>",\n    () => \`<script type="application/ld+json"\${id ? \` id="\${id}"\` : ""}>\${JSON.stringify(data)}</script>\\n</head>\`\n  );`],
  [`modified: LEDGER[path]?.dateModified }));`, `modified: LEDGER[path]?.dateModified }), ARTICLE_SCHEMA_ID);`],
  [`    author: post.author || "LadhaQuest Team",`, `    author: post.author || "LadhaQuest Team",\n    image: post.image,\n    category: post.category,\n    tags: post.tags,`],
  [/  html = injectJsonLd\(html, \{\n    "@context": "https:\/\/schema.org",\n    "@type": "BlogPosting"[\s\S]*?\n  \}\);/, `  html = injectJsonLd(\n    html,\n    blogSchema({ ...post, image: post.image_url || post.image, author: post.author_name || post.author }, { datePublished: published, dateModified: modified }),\n    ARTICLE_SCHEMA_ID\n  );`],
]);
const imp = `import { ArticleSchema } from "@/components/seo/ArticleSchema";\nimport { UpdatedDate }`;
patch("src/pages/AcademyLesson.tsx", [
  [`import { UpdatedDate }`, imp],
  [`      <Navigation />`, `      <ArticleSchema path={\`/academy/\${lesson.slug}\`} headline={lesson.title} description={lesson.summary} />\n      <Navigation />`],
]);
patch("src/pages/ComparisonGuide.tsx", [
  [`import { UpdatedDate }`, imp],
  [`      <Navigation />`, `      <ArticleSchema path={guide.path} headline={guide.h1} description={guide.description} />\n      <Navigation />`],
]);
patch("src/pages/SeoPillar.tsx", [
  [`import { UpdatedDate }`, imp],
  [`      <Navigation />`, `      {isDatedArticle(pillar.path) && <ArticleSchema path={pillar.path} headline={pillar.h1} description={pillar.description} />}\n      <Navigation />`],
]);
// The shell's Article node must not follow the visitor to another page.
patch("src/components/seo/PageMeta.tsx", [
  [`import { isDatedArticle } from '@/lib/contentDates.mjs';`, `import { isDatedArticle } from '@/lib/contentDates.mjs';\nimport { ARTICLE_SCHEMA_ID } from '@/lib/articleSchema.mjs';`],
  [`    if (!isDatedArticle(window.location.pathname.replace(/\\/+$/, ''))) {`, `    const here = window.location.pathname.replace(/\\/+$/, '');\n    const article = document.getElementById(ARTICLE_SCHEMA_ID);\n    if (article && !article.textContent?.includes(\`"https://www.ladhaquest.com\${here}"\`)) article.remove();\n    if (!isDatedArticle(here)) {`],
]);
