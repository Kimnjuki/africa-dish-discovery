import {
  buildRecipeVideoObject as buildRecipeVideoObjectJs,
  toVideoEmbedUrl as toVideoEmbedUrlJs,
  videoThumbnailUrl as videoThumbnailUrlJs,
} from "./recipeSchemaVideo.mjs";

export function toVideoEmbedUrl(url: string): string | null {
  return toVideoEmbedUrlJs(url);
}

export function videoThumbnailUrl(
  videoUrl: string,
  fallbackImage?: string | null
): string {
  return videoThumbnailUrlJs(videoUrl, fallbackImage);
}

export function buildRecipeVideoObject(opts: {
  videoUrl?: string | null;
  recipeName: string;
  description?: string | null;
  uploadDate?: string | null;
  thumbnailFallback?: string | null;
}): Record<string, unknown> | undefined {
  return buildRecipeVideoObjectJs(opts) as Record<string, unknown> | undefined;
}
