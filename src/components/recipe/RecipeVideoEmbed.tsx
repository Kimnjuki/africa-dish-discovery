import { useEffect } from "react";
import { buildRecipeVideoObject, toVideoEmbedUrl } from "@/lib/recipeSchemaVideo";

interface RecipeVideoEmbedProps {
  videoUrl: string;
  recipeName: string;
  recipeUrl: string;
  /** Prefer recipe created_at — avoid using "today" as uploadDate. */
  uploadDate?: string | null;
  description?: string | null;
  thumbnailUrl?: string | null;
}

/** Lazy privacy-friendly video embed. Recipe.video JSON-LD lives on RecipeSchema. */
export function RecipeVideoEmbed({
  videoUrl,
  recipeName,
  recipeUrl,
  uploadDate,
  description,
  thumbnailUrl,
}: RecipeVideoEmbedProps) {
  const embed = toVideoEmbedUrl(videoUrl);

  // Keep a standalone VideoObject only when RecipeSchema is absent (defensive).
  // Prefer the nested Recipe.video property for GSC Recipe enrichment.
  useEffect(() => {
    if (!embed) return;
    const id = `video-schema-${encodeURIComponent(recipeUrl)}`;
    // Skip if Recipe JSON-LD already carries video (injected by RecipeSchema).
    const recipeScripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]')
    );
    for (const el of recipeScripts) {
      try {
        const data = JSON.parse(el.textContent || "");
        if (data?.["@type"] === "Recipe" && data.video) return;
      } catch {
        /* ignore */
      }
    }

    const schema = {
      "@context": "https://schema.org",
      ...buildRecipeVideoObject({
        videoUrl,
        recipeName,
        description,
        uploadDate,
        thumbnailFallback: thumbnailUrl,
      }),
    };
    if (!schema["@type"]) return;

    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.id = id;
    tag.text = JSON.stringify(schema);
    document.getElementById(id)?.remove();
    document.head.appendChild(tag);
    return () => {
      document.getElementById(id)?.remove();
    };
  }, [embed, recipeName, recipeUrl, videoUrl, uploadDate, description, thumbnailUrl]);

  if (!embed) {
    return (
      <p className="text-sm">
        <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          Watch recipe video
        </a>
      </p>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg border bg-muted">
      <iframe
        title={`${recipeName} video`}
        src={embed}
        className="h-full w-full"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
