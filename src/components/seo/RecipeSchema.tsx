import { useEffect } from "react";
import type { IngredientValue, StepValue } from "@/types/content";
import { recipeSchemaImageList, toAbsoluteImageUrl } from "@/lib/recipeSchemaImages";
import { buildRecipeKeywords } from "@/lib/recipeSchemaKeywords";
import { buildRecipeNutrition } from "@/lib/recipeSchemaNutrition";
import { resolveRecipeTimes, toIsoDuration } from "@/lib/recipeSchemaTimes";
import { buildRecipeVideoObject } from "@/lib/recipeSchemaVideo";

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

function ingredientText(ing: IngredientValue): string {
  if (typeof ing === "string") return ing;
  const qty = ing.quantity ?? ing.amount;
  const unit = ing.unit ? ` ${ing.unit}` : "";
  const name = ing.name || ing.ingredient || ing.item || "";
  if (qty != null && name) return `${qty}${unit} ${name}`.trim();
  return name || String(ing);
}

function stepText(step: StepValue): string {
  if (typeof step === "string") return step;
  return String(step.instruction || step.text || step.description || step.name || "");
}

function suitableForDiet(tags?: string[] | null): string[] | undefined {
  if (!tags?.length) return undefined;
  const map: Record<string, string> = {
    vegan: "https://schema.org/VeganDiet",
    vegetarian: "https://schema.org/VegetarianDiet",
    "gluten-free": "https://schema.org/GlutenFreeDiet",
    "gluten free": "https://schema.org/GlutenFreeDiet",
    keto: "https://schema.org/KetogenicDiet",
    "low-carb": "https://schema.org/LowCalorieDiet",
    halal: "https://schema.org/HalalDiet",
  };
  const urls = tags
    .map((t) => map[t.toLowerCase().trim()])
    .filter((u): u is string => Boolean(u));
  return urls.length ? [...new Set(urls)] : undefined;
}

/** Injects schema.org/Recipe JSON-LD into document head for the current recipe. */
export const RecipeSchema = ({
  recipe,
  authorName = null,
  authorUrl = null,
  rating = null,
  siteOrigin = "https://www.ladhaquest.com",
}: RecipeSchemaProps) => {
  useEffect(() => {
    const slug = recipe.slug || "";
    const times = resolveRecipeTimes(recipe);

    // Absolute multi-size URLs for Google Recipe Gallery CTR (never placeholder.svg).
    const images = recipeSchemaImageList(recipe.image_url, siteOrigin);

    // Use Person when a named human author is available; fall back to Organization.
    // Person is preferred by Google when creator_profiles exist.
    const authorNode = authorName
      ? {
          "@type": "Person",
          name: authorName,
          ...(authorUrl ? { url: authorUrl } : {}),
        }
      : {
          "@type": "Organization",
          name: "LadhaQuest",
          url: siteOrigin,
        };

    const schema: Record<string, unknown> = {
      "@context": "https://schema.org/",
      "@type": "Recipe",
      name: recipe.name,
      image: images,
      author: authorNode,
      publisher: {
        "@type": "Organization",
        name: "LadhaQuest",
        url: siteOrigin,
      },
      datePublished: recipe.created_at || undefined,
      description:
        recipe.summary ||
        recipe.brief_description ||
        `Authentic ${recipe.country || "African"} recipe for ${recipe.name}`,
      recipeCuisine: recipe.cuisine_type || recipe.country || "African",
      recipeCategory: recipe.category || "Main Course",
      keywords: buildRecipeKeywords(recipe),
      // Local / native names help diaspora + orthographic search (GSC).
      ...(() => {
        const primary = String(recipe.name || "")
          .trim()
          .toLowerCase();
        const names = [
          ...new Set(
            (Array.isArray(recipe.local_names) ? recipe.local_names : [])
              .map((n) => String(n || "").trim())
              .filter((n) => n && n.toLowerCase() !== primary)
          ),
        ];
        return names.length ? { alternateName: names } : {};
      })()
      recipeYield: `${recipe.servings || 4} servings`,
      prepTime: toIsoDuration(times.prep),
      cookTime: toIsoDuration(times.cook, { allowZero: times.cookIsZero }),
      totalTime: toIsoDuration(times.total),
      recipeIngredient: Array.isArray(recipe.ingredients)
        ? recipe.ingredients.map(ingredientText).filter(Boolean)
        : [],
      recipeInstructions: Array.isArray(recipe.steps)
        ? recipe.steps.map((step, index) => {
            const stepObj =
              step && typeof step === "object"
                ? (step as { image?: string; image_url?: string })
                : null;
            const stepImage = toAbsoluteImageUrl(
              stepObj?.image || stepObj?.image_url || recipe.image_url,
              siteOrigin
            );
            // Always emit url — GSC flags missing HowToStep.url as an enrichment issue.
            const stepPath = slug
              ? `/recipe/${slug}`
              : typeof window !== "undefined"
                ? window.location.pathname.replace(/\/+$/, "") || "/recipe"
                : "/recipe";
            return {
              "@type": "HowToStep",
              position: index + 1,
              name: `Step ${index + 1}`,
              text: stepText(step),
              url: `${siteOrigin}${stepPath}#step${index + 1}`,
              // Recommended by Google for richer HowTo; use step photo when present,
              // otherwise the recipe hero already shown on the page.
              image: stepImage,
            };
          })
        : [],
      nutrition: buildRecipeNutrition(recipe),
      suitableForDiet: suitableForDiet(recipe.dietary_tags),
      isAccessibleForFree: true,
      mainEntityOfPage: slug ? `${siteOrigin}/recipe/${slug}` : undefined,
    };

    if (rating && rating.count > 0 && rating.average > 0) {
      schema.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: Number(rating.average.toFixed(2)),
        ratingCount: rating.count,
        reviewCount: rating.count,
        bestRating: 5,
        worstRating: 1,
      };
    }

    const video = buildRecipeVideoObject({
      videoUrl: recipe.video_url,
      recipeName: recipe.name,
      description: recipe.summary || recipe.brief_description,
      uploadDate: recipe.created_at,
      thumbnailFallback: images[0],
    });
    if (video) schema.video = video;

    // Drop undefined keys so JSON-LD stays clean for crawlers
    const cleaned = JSON.parse(
      JSON.stringify(schema, (_k, v) => (v === undefined || v === null || v === "" ? undefined : v))
    );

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
  }, [recipe, authorName, authorUrl, rating, siteOrigin]);

  return null;
};
