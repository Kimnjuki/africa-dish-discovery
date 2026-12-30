import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CULTURAL_NOTE_SLUG_FILTER } from "@/lib/culturalNotePages.mjs";
import Navigation from "@/components/Navigation";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Loader2 } from "lucide-react";
import { getSeasonalCollection } from "@/data/seasonalCollections";
import SeasonalCollections from "@/pages/SeasonalCollections";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";
import { collectionSeoDescription, collectionSeoTitle } from "@/lib/collectionSeo.mjs";
import { moreCollections } from "@/lib/collectionLinks.mjs";
import { seoTitle } from "@/lib/seoTitle.mjs";

interface CollectionRow {
  id: string;
  slug: string;
  title: string;
  intro: string | null;
  min_recipes: number;
  seo_title: string | null;
  seo_description: string | null;
}

interface RecipeCard {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  image_url: string | null;
}

const RECIPE_ID_CHUNK = 80;

async function fetchPublishedRecipesByIds(ids: string[]): Promise<RecipeCard[]> {
  const recs: RecipeCard[] = [];
  for (let i = 0; i < ids.length; i += RECIPE_ID_CHUNK) {
    const chunk = ids.slice(i, i + RECIPE_ID_CHUNK);
    const { data, error } = await supabase
      .from("recipes")
      .select("id,slug,name,summary,image_url")
      .not("slug", "in", CULTURAL_NOTE_SLUG_FILTER)
      .in("id", chunk)
      .eq("status", "published");
    if (error) throw error;
    recs.push(...((data ?? []) as RecipeCard[]));
  }
  recs.sort((a, b) => a.name.localeCompare(b.name));
  return recs;
}

export default function CollectionPage() {
  const { slug = "" } = useParams();
  const seasonal = Boolean(slug && getSeasonalCollection(slug));
  const [collection, setCollection] = useState<CollectionRow | null>(null);
  const [recipes, setRecipes] = useState<RecipeCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [thin, setThin] = useState(false);

  useEffect(() => {
    if (seasonal) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      type LooseDb = {
        from: (table: string) => {
          select: (cols: string) => {
            eq: (col: string, val: string | boolean) => {
              eq: (col: string, val: boolean) => { maybeSingle: () => Promise<{ data: CollectionRow | null }> };
            };
          };
        };
        rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown }>;
      };
      const db = supabase as unknown as LooseDb;
      const { data: col } = await db
        .from("collections")
        .select("id,slug,title,intro,min_recipes,seo_title,seo_description")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (cancelled) return;
      if (!col) {
        setCollection(null);
        setRecipes([]);
        setLoading(false);
        return;
      }
      setCollection(col);

      const { data: ids } = await db.rpc("collection_recipes", { p_slug: slug });
      const recipeRows = (ids ?? []) as Array<{ recipe_id: string }>;
      const recipeIds = recipeRows.map((r) => r.recipe_id).filter(Boolean);
      if (!recipeIds.length) {
        setRecipes([]);
        setThin(true);
        setLoading(false);
        return;
      }

      const recs = await fetchPublishedRecipesByIds(recipeIds);

      if (!cancelled) {
        setRecipes(recs);
        setThin(recs.length < (col.min_recipes ?? 8));
        setLoading(false);
      }
    })().catch(() => {
      if (!cancelled) {
        setRecipes([]);
        setThin(true);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug, seasonal]);

  if (seasonal) return <SeasonalCollections />;

  const description = collectionSeoDescription(
    slug || "",
    collection?.seo_description || collection?.intro || ""
  );

  return (
    <div className="min-h-screen flex flex-col">
      <PageMeta title={collection ? seoTitle(collection.title, collectionSeoTitle(slug, collection.seo_title)) : "Recipe Collections | LadhaQuest"} description={description} noIndex={thin} />
      <Navigation />
      <main className="container mx-auto max-w-5xl flex-1 px-4 py-10">
        {loading ? (
          <Loader2 className="h-8 w-8 animate-spin" />
        ) : !collection ? (
          <p className="text-muted-foreground">Collection not found.</p>
        ) : (
          <>
            <h1 className="font-display text-3xl font-semibold tracking-tight">{collection.title}</h1>
            {(collection.intro || description) && (
              <p className="mt-3 max-w-2xl text-muted-foreground">
                {collection.intro || description}
              </p>
            )}
            {thin && (
              <p className="mt-4 text-sm text-amber-700 dark:text-amber-300">
                This collection is still growing ({recipes.length} recipes).
              </p>
            )}
            <ul className="mt-8 grid gap-6 sm:grid-cols-2">
              {recipes.map((r) => (
                <li key={r.id}>
                  <Link
                    to={`/recipe/${canonicalRecipeSlug(r.slug)}`}
                    className="group block overflow-hidden rounded-lg border border-border/80"
                  >
                    {r.image_url && (
                      <img
                        src={r.image_url}
                        alt={r.name}
                        className="aspect-[16/10] w-full object-cover transition group-hover:scale-[1.02]"
                        loading="lazy"
                      />
                    )}
                    <div className="p-4">
                      <h2 className="font-medium group-hover:underline">{r.name}</h2>
                      {r.summary && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{r.summary}</p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <RelatedLinks path={`/collections/${slug}`} />
            <section className="mt-10">
              <h2 className="mb-3 text-lg font-semibold">More collections</h2>
              <ul className="space-y-2">
                {moreCollections(slug || "").map((c) => (
                  <li key={c.slug}>
                    <Link to={c.href} className="text-primary hover:underline">
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}