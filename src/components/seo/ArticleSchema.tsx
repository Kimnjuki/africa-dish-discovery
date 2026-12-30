import { useEffect } from "react";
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
        url: `https://www.ladhaquest.com${path}`,
        published: dates?.datePublished,
        modified: dates?.dateModified,
      })}
    />
  );
}
