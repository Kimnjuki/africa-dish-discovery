import { useMemo, useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { moreCollections } from "@/lib/collectionLinks.mjs";
import { seoTitle } from "@/lib/seoTitle.mjs";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import RecipeImagePlaceholder from "@/components/RecipeImagePlaceholder";
import {
  SEASONAL_COLLECTIONS,
  getActiveSeasonalCollections,
  getSeasonalCollection,
} from "@/data/seasonalCollections";
import { supabase } from "@/integrations/supabase/client";
import NotFound from "@/pages/NotFound";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";
import { collectionSeoDescription } from "@/lib/collectionSeo.mjs";

type RecipeRow = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  country: string | null;
};

type DbCollection = {
  slug: string;
  title: string;
  intro: string | null;
  seo_description: string | null;
};

const SeasonalCollections = () => {
  const { slug } = useParams<{ slug?: string }>();
  const collection = slug ? getSeasonalCollection(slug) : null;
  const active = useMemo(() => getActiveSeasonalCollections(), []);
  const [recipes, setRecipes] = useState<RecipeRow[]>([]);
  const [loading, setLoading] = useState(Boolean(slug));
  const [dbCollections, setDbCollections] = useState<DbCollection[]>([]);

  useEffect(() => {
    if (slug) return;
    let cancelled = false;
    (async () => {
      type LooseDb = {
        from: (table: string) => {
          select: (cols: string) => {
            eq: (col: string, val: boolean) => {
              order: (
                col: string,
                opts: { ascending: boolean }
              ) => Promise<{ data: DbCollection[] | null }>;
            };
          };
        };
      };
      const db = supabase as unknown as LooseDb;
      const { data } = await db
        .from("collections")
        .select("slug,title,intro,seo_description")
        .eq("is_active", true)
        .order("title", { ascending: true });
      if (!cancelled) setDbCollections(data || []);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!collection) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { applyPublicRecipeGate } = await import("@/lib/recipe-lifecycle");
      const { data } = await applyPublicRecipeGate(
        supabase
          .from("recipes")
          .select("id,name,slug,image_url,country")
          .in(
            "slug",
            collection.recipeSlugs.map((s) => canonicalRecipeSlug(s))
          )
      ).limit(24);
      if (!cancelled) {
        setRecipes((data as RecipeRow[]) || []);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [collection]);

  if (slug && !collection) return <NotFound />;

  if (!slug) {
    return (
      <div className="min-h-screen bg-background">
        <PageMeta
          title="African Recipe Collections | LadhaQuest"
          description="Holiday menus and curated African recipe collections, including Ramadan, Eid, Sahel cooking, millet staples, and mild dishes with no chilli."
          canonical="https://www.ladhaquest.com/collections"
        />
        <Navigation />
        <main className="container mx-auto max-w-4xl px-4 pb-16 pt-24 sm:px-6">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collections" }]} />
          <h1 className="mb-3 text-3xl font-bold sm:text-4xl">African recipe collections</h1>
          <p className="mb-8 text-muted-foreground">
            Holiday menus and curated collections — evergreen URLs for seasonal cooking, Sahel staples, millet, and mild dishes.
          </p>
          {active.length > 0 && (
            <p className="mb-6 text-sm">
              <Badge className="mr-2">Now featuring</Badge>
              {active.map((c) => c.title).join(" · ")}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {SEASONAL_COLLECTIONS.map((c) => (
              <Link
                key={c.slug}
                to={`/collections/${c.slug}`}
                className="rounded-lg border p-5 hover:border-primary/50"
              >
                <h2 className="mb-2 text-lg font-semibold">{c.title}</h2>
                <p className="text-sm text-muted-foreground">{c.description}</p>
              </Link>
            ))}
            {dbCollections.map((c) => (
              <Link
                key={c.slug}
                to={`/collections/${c.slug}`}
                className="rounded-lg border p-5 hover:border-primary/50"
              >
                <h2 className="mb-2 text-lg font-semibold">{c.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {collectionSeoDescription(c.slug, c.seo_description || c.intro || "") ||
                    "Curated African recipes from the LadhaQuest catalog."}
                </p>
              </Link>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={seoTitle(collection!.title, collection!.seoTitle)}
        description={collection!.description}
        canonical={`https://www.ladhaquest.com/collections/${collection!.slug}`}
      />
      <Navigation />
      <main className="container mx-auto max-w-4xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Collections", href: "/collections" },
            { label: collection!.title },
          ]}
        />
        <h1 className="mb-3 text-3xl font-bold">{collection!.title}</h1>
        <p className="mb-2 text-muted-foreground">{collection!.description}</p>
        <p className="mb-8 rounded-md border border-primary/20 bg-primary/5 p-4 text-sm">
          {collection!.heroNote}
        </p>
        <h2 className="mb-4 text-xl font-semibold">Recipes in this collection</h2>
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {recipes.map((r) => (
              <Link
                key={r.id}
                to={`/recipe/${canonicalRecipeSlug(r.slug)}`}
                className="flex gap-3 rounded-lg border p-3 hover:border-primary/50"
              >
                <div className="h-16 w-16 overflow-hidden rounded bg-muted">
                  <RecipeImagePlaceholder
                    name={r.name}
                    country={r.country || undefined}
                    imageUrl={r.image_url}
                    className="h-16 w-16"
                  />
                </div>
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.country}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
        <ul className="mt-8 space-y-2">
          {collection!.links.map((l) => (
            <li key={l.href}>
              <Link to={l.href} className="text-primary hover:underline">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <RelatedLinks path={`/collections/${collection!.slug}`} />
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">More collections</h2>
          <ul className="space-y-2">
            {moreCollections(collection!.slug).map((c) => (
              <li key={c.slug}>
                <Link to={c.href} className="text-primary hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default SeasonalCollections;
