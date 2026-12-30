/** Article JSON-LD shared by the prerendered shells and the app. Dates are left out when unknown. */
import { schemaDates } from "./contentDates.mjs";

const SITE = "https://www.ladhaquest.com";
export const ARTICLE_SCHEMA_ID = "article-schema";

const absolute = (url) => (!url || /placeholder\.svg$/.test(url) ? `${SITE}/og-image.jpg` : url.startsWith("/") ? SITE + url : url);

/** Cuts at a word boundary. */
function headlineText(value, max = 110) {
  const text = String(value || "").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  return cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : max).replace(/[\s,;:–—-]+$/, "");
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
    "@id": `${url}#article`,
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
      logo: { "@type": "ImageObject", url: `${SITE}/pwa-512x512.png` },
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
    url: `${SITE}/blog/${post.slug}`,
    image: post.image,
    author: post.author,
    published: dates?.datePublished || post.publishedAt,
    modified: dates?.dateModified || post.updatedAt || post.publishedAt,
    section: post.category,
    keywords: post.tags?.join(", "),
  });
}
