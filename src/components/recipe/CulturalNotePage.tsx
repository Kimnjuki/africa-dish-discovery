import { useEffect } from "react";
import { Link } from "react-router-dom";
import { suppressAds } from "@/lib/adsense";
import { Globe2, TriangleAlert } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import RecipeImagePlaceholder from "@/components/RecipeImagePlaceholder";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SourceCitations } from "@/components/cultural/SourceCitations";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { countryPath } from "@/lib/countryCanonical";
import { toCanonicalUrl } from "@/lib/recipeSeoOverrides";
import { CULTURAL_NOTE_SAFETY, culturalNoteMeta } from "@/lib/culturalNotePages.mjs";
import { recipePhotoCredit } from "@/lib/recipePhotoCredits.mjs";
import type { CookableRecipe } from "@/types/content";

/** Cultural description of a spirit, with no recipe, cooking tools, Recipe markup or ads. */
export function CulturalNotePage({ recipe, slug }: { recipe: CookableRecipe; slug: string }) {
  useEffect(() => suppressAds(), []);
  const meta = culturalNoteMeta(recipe);
  const country = recipe.country || "";
  const photoCredit = recipePhotoCredit(recipe);
  const hasPhoto = Boolean(recipe.image_url) && !/og-image\.jpg$/.test(recipe.image_url || "");

  return (
    <div className="min-h-screen">
      <PageMeta
        title={meta.title}
        description={meta.description}
        canonical={toCanonicalUrl(`/recipe/${slug}`)}
        type="article"
        noIndex
      />
      <Navigation />
      <main className="pt-20 pb-16">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              ...(country ? [{ label: country, href: countryPath(country) }] : []),
              { label: recipe.name },
            ]}
          />
          <header className="space-y-3">
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{recipe.name}</h1>
            {country && <Badge variant="secondary">{country}</Badge>}
            <p className="text-lg">{recipe.summary}</p>
          </header>

          <div role="note" className="flex gap-3 rounded-md border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <p>{recipe.safety_notes || CULTURAL_NOTE_SAFETY}</p>
          </div>

          {hasPhoto && (
            <figure>
              <div className="h-64 overflow-hidden rounded-lg sm:h-80">
                <RecipeImagePlaceholder
                  name={recipe.name}
                  country={country}
                  imageUrl={recipe.image_url}
                  className="h-full min-h-64 w-full !aspect-auto"
                  width={1200}
                  height={900}
                  priority
                />
              </div>
              {photoCredit && (
                <figcaption className="mt-2 text-xs text-muted-foreground">
                  Photo:{" "}
                  <a href={photoCredit.source} target="_blank" rel="noopener noreferrer" className="underline">{photoCredit.author}</a>,{" "}
                  <a href={photoCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{photoCredit.license}</a>, via {photoCredit.via} (resized)
                </figcaption>
              )}
            </figure>
          )}

          {recipe.history && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Globe2 className="h-5 w-5 text-primary" />Cultural context</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-muted-foreground">
                <p className="whitespace-pre-line">{recipe.history}</p>
                <SourceCitations sources={recipe.history_sources} />
              </CardContent>
            </Card>
          )}

          {country && (
            <p>
              <Link to={countryPath(country)} className="text-primary hover:underline">Browse {country} recipes</Link>
            </p>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
