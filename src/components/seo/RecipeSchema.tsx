import { useEffect } from "react";
import type { IngredientValue, StepValue } from "@/types/content";
import { recipeSchemaImageList } from "@/lib/recipeSchemaImages";
import { recipeSchemaPhotos } from "@/lib/recipeSchemaPhoto.mjs";
import { buildRecipeKeywords } from "@/lib/recipeSchemaKeywords";
import { buildRecipeNutrition } from "@/lib/recipeSchemaNutrition";
import { totalMinutes } from "@/lib/recipe-time";
import { resolveRecipeTimes, toIsoDuration } from "@/lib/recipeSchemaTimes";
import { buildRecipeVideoObject } from "@/lib/recipeSchemaVideo";
import {
  howToStepName,
  recipeCategoryValue,
  recipeCuisineValues,
  recipeSchemaName,
  schemaAggregateRating,
} from "@/lib/recipeSchemaPolicy.mjs";
import { recipeModifiedDate } from "@/lib/recipeModifiedDate.mjs";
import { ingredientToText } from "@/lib/recipeUnits";
import { useContentDates } from "@/hooks/useContentDates";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";

export interface RecipeSchemaRating {
  average: number;
  count: number;
}

export interface RecipeSchemaNutrition {
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
}

interface RecipeSchemaProps {
  recipe: {
    name: string;
    image_url?: string | null;
    /** Real cook video URL only — never invent for SEO. */
    video_url?: string | null;
    summary?: string | null;
    brief_description?: string | null;
    country?: string | null;
    cuisine_type?: string | null;
    category?: string | null;
    prep_time?: number | null;
    prep_time_minutes?: number | null;
    cook_time?: number | null;
    cook_time_minutes?: number | null;
    diet_claims_verified?: boolean | null;
    total_time_minutes?: number | null;
    servings?: number | null;
    difficulty?: string | null;
    ingredients?: IngredientValue[] | null;
    steps?: StepValue[] | null;
    tags?: string[] | null;
    dietary_tags?: string[] | null;
    occasion_tags?: string[] | null;
    local_names?: string[] | null;
    ethnic_group?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
    slug?: string | null;
    calories?: number | null;
    protein?: number | null;
    carbs?: number | null;
    fats?: number | null;
  };
  /**
   * When a real human creator profile exists, pass their name (and optionally
   * their profile URL). The schema will emit Person instead of Organization.
   * Person is preferred by Google for recipe content — use it whenever
   * creator_profiles are available.
   */
  authorName?: string | null;
  authorUrl?: string | null;
  /** Only pass when real reviews exist — never invent ratings for SEO. */
  rating?: RecipeSchemaRating | null;
  siteOrigin?: string;
}

function stepText(step: StepValue): string {
  if (typeof step === "string") return step;
  return String(step.instruction || step.text || step.description || step.name || "");
}

// T02: suitableForDiet must not emit from legacy dietary_tags (unsafe claims).
// Re-enable via diet-claims.ts once derived/verified coverage exists.

/** Injects schema.org/Recipe JSON-LD into document head for the current recipe. */
export const RecipeSchema = ({
  recipe,
  authorName = null,
  authorUrl = null,
  rating = null,
  siteOrigin = "https://www.ladhaquest.com",
}: RecipeSchemaProps) => {
  const { dates, pending } = useContentDates(recipe.slug ? `/recipe/${canonicalRecipeSlug(recipe.slug)}` : null);
  useEffect(() => {
    if (pending) return;
    const slug = recipe.slug || "";
    // T12 canonical columns first (minutes), then legacy prep_time / cook_time via resolveRecipeTimes.
    const times = resolveRecipeTimes({
      prep_time: recipe.prep_time_minutes ?? recipe.prep_time,
      prep_time_minutes: recipe.prep_time_minutes,
      cook_time: recipe.cook_time_minutes ?? recipe.cook_time,
      cook_time_minutes: recipe.cook_time_minutes,
      steps: recipe.steps,
    });
    const totalForSchema =
      recipe.total_time_minutes != null ? totalMinutes(recipe) || times.total : times.total;

    // Only a photo of the dish; otherwise the image is left out.
    const images = recipeSchemaPhotos({ slug: canonicalRecipeSlug(slug), image_url: recipe.image_url }, siteOrigin);

    // Use Person when a named human author is available; fall back to Organization.
    // Person is preferred by Google when creator_profiles exist.
    const resolvedName = recipeSchemaName(recipe.name, slug);
    const authorLabel = String(authorName || "").trim();
    const authorNode = authorLabel
      ? {
          "@type": "Person",
          name: authorLabel,
          ...(authorUrl ? { url: authorUrl } : {}),
        }
      : {
          "@type": "Organization",
          name: "LadhaQuest",
          url: siteOrigin,
        };

    // Local / native names help diaspora + orthographic search (GSC).
    const primaryName = resolvedName.toLowerCase();
    const alternateName = [
      ...new Set(
        (Array.isArray(recipe.local_names) ? recipe.local_names : [])
          .map((n) => String(n || "").trim())
          .filter((n) => n && n.toLowerCase() !== primaryName)
      ),
    ];

    const schema: Record<string, unknown> = {
      "@context": "https://schema.org/",
      "@type": "Recipe",
      name: resolvedName,
      image: images.length ? images : undefined,
      author: authorNode,
      publisher: {
        "@type": "Organization",
        name: "LadhaQuest",
        url: siteOrigin,
      },
      datePublished: (dates ? dates.datePublished : recipe.created_at) || undefined,
      dateModified: dates?.dateModified || recipeModifiedDate(recipe),
      description:
        recipe.summary ||
        recipe.brief_description ||
        `Authentic ${recipe.country || "African"} recipe for ${resolvedName}`,
      recipeCuisine: recipeCuisineValues(recipe),
      recipeCategory: recipeCategoryValue(recipe.category),
      keywords: buildRecipeKeywords(recipe),
      ...(alternateName.length ? { alternateName } : {}),
      recipeYield: recipe.servings ? `${recipe.servings} servings` : undefined,
      prepTime: toIsoDuration(times.prep),
      cookTime: toIsoDuration(times.cook, { allowZero: times.cookIsZero }),
      totalTime: toIsoDuration(totalForSchema),
      recipeIngredient: Array.isArray(recipe.ingredients)
        ? recipe.ingredients.map(ingredientToText).filter(Boolean)
        : [],
      recipeInstructions: Array.isArray(recipe.steps)
        ? recipe.steps.map((step, index) => {
            const stepObj =
              step && typeof step === "object"
                ? (step as { image?: string; image_url?: string })
                : null;
            const stepImage = recipeSchemaImageList(stepObj?.image || stepObj?.image_url, siteOrigin)[0] || images[0];
            // Always emit url — GSC flags missing HowToStep.url as an enrichment issue.
            const stepPath = slug
              ? `/recipe/${slug}`
              : typeof window !== "undefined"
                ? window.location.pathname.replace(/\/+$/, "") || "/recipe"
                : "/recipe";
            const text = stepText(step);
            return {
              "@type": "HowToStep",
              position: index + 1,
              // Descriptive name — GSC Guided Recipes flags empty / "Step N" names.
              name: howToStepName(text, index),
              text,
              url: `${siteOrigin}${stepPath}#step${index + 1}`,
              // Recommended by Google for richer HowTo; use step photo when present,
              // otherwise the recipe hero already shown on the page.
              image: stepImage,
            };
          })
        : [],
      nutrition: buildRecipeNutrition(recipe),
      // omitted until diet claims are derived/verified (T02)
      isAccessibleForFree: true,
      mainEntityOfPage: slug ? `${siteOrigin}/recipe/${slug}` : undefined,
    };

    const aggregateRating = schemaAggregateRating(rating);
    if (aggregateRating) schema.aggregateRating = aggregateRating;

    const video = buildRecipeVideoObject({
      videoUrl: recipe.video_url,
      recipeName: resolvedName,
      description: recipe.summary || recipe.brief_description,
      uploadDate: recipe.created_at,
      thumbnailFallback: images[0],
    });
    if (video) schema.video = video;

    // Drop undefined keys so JSON-LD stays clean for crawlers.
    // Keep `name` even if other empty strings are stripped — GSC treats
    // a missing Recipe/HowToStep/Person name as a critical rich-result error.
    const cleaned = JSON.parse(
      JSON.stringify(schema, (k, v) => {
        if (k === "name") return v;
        return v === undefined || v === null || v === "" ? undefined : v;
      })
    );
    if (!String(cleaned.name || "").trim()) cleaned.name = resolvedName;

    const scriptId = `recipe-schema-${slug || recipe.name}`;

    // Remove prerendered / duplicate Recipe JSON-LD first. Stale shells without
    // nutrition|aggregateRating otherwise stay in the DOM and fail GSC validation
    // even after this richer client schema is injected.
    for (const el of Array.from(
      document.querySelectorAll('script[type="application/ld+json"]')
    )) {
      if (el.id === scriptId) {
        el.remove();
        continue;
      }
      try {
        const data = JSON.parse(el.textContent || "");
        const nodes = Array.isArray(data) ? data : [data];
        const isRecipe = nodes.some(
          (n) =>
            n &&
            (n["@type"] === "Recipe" ||
              (Array.isArray(n["@type"]) && n["@type"].includes("Recipe")))
        );
        if (isRecipe) el.remove();
      } catch {
        /* ignore non-JSON */
      }
    }

    const scriptTag = document.createElement("script");
    scriptTag.type = "application/ld+json";
    scriptTag.text = JSON.stringify(cleaned);
    scriptTag.id = scriptId;
    document.head.appendChild(scriptTag);

    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [recipe, authorName, authorUrl, rating, siteOrigin, dates, pending]);

  // The prerendered Article node describes this recipe only, so drop it on the way to another page.
  const pageSlug = recipe.slug;
  useEffect(() => () => document.getElementById("article-schema")?.remove(), [pageSlug]);

  return null;
};
