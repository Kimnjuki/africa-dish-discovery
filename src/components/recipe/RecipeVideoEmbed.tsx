import { useEffect } from "react";

interface RecipeVideoEmbedProps {
  videoUrl: string;
  recipeName: string;
  recipeUrl: string;
}

function toEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

/** Lazy privacy-friendly video embed + VideoObject JSON-LD (F30). */
export function RecipeVideoEmbed({ videoUrl, recipeName, recipeUrl }: RecipeVideoEmbedProps) {
  const embed = toEmbedUrl(videoUrl);

  useEffect(() => {
    if (!embed) return;
    const id = `video-schema-${encodeURIComponent(recipeUrl)}`;
    const schema = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: `${recipeName} video`,
      description: `Watch how to cook ${recipeName} on LadhaQuest.`,
      contentUrl: videoUrl,
      embedUrl: embed,
      thumbnailUrl: `https://www.ladhaquest.com/og-image.jpg`,
      uploadDate: new Date().toISOString().slice(0, 10),
    };
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.id = id;
    tag.text = JSON.stringify(schema);
    document.getElementById(id)?.remove();
    document.head.appendChild(tag);
    return () => {
      document.getElementById(id)?.remove();
    };
  }, [embed, recipeName, recipeUrl, videoUrl]);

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
