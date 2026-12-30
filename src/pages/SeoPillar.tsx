import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { ArticleSchema } from "@/components/seo/ArticleSchema";
import { UpdatedDate } from "@/components/seo/ContentDates";
import { isDatedArticle } from "@/lib/contentDates.mjs";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqSchema } from "@/components/seo/FaqSchema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import RecipeImagePlaceholder from "@/components/RecipeImagePlaceholder";
import { supabase } from "@/integrations/supabase/client";
import { getSeoPillar } from "@/lib/seoPillars";
import { countryPostgrestOr } from "@/lib/countryCanonical";
import NotFound from "@/pages/NotFound";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";
import { dietLabelConflict } from "@/lib/dietTagCheck.mjs";

type RecipeRow = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  brief_description: string | null;
  country: string | null;
  category: string | null;
};

const SeoPillar = () => {
  const { pathname } = useLocation();
  const pillar = getSeoPillar(pathname);
  const [recipes, setRecipes] = useState<RecipeRow[]>([]);
  const [loading, setLoading] = useState(true);

  const featured = useMemo(() => new Set(pillar?.featuredSlugs || []), [pillar]);

  useEffect(() => {
    if (!pillar) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      let rows: RecipeRow[] = [];

      if (pillar.featuredSlugs?.length) {
        const { data } = await supabase
          .from("recipes")
          .select("id,name,slug,image_url,brief_description,country,category")
          .in("slug", pillar.featuredSlugs)
          .eq("status", "published")
          .eq("noindex", false)
          .limit(24);
        rows = (data as RecipeRow[]) || [];
      }

      if (rows.length < 8 && pillar.countrySlug) {
        const { data } = await supabase
          .from("recipes")
          .select("id,name,slug,image_url,brief_description,country,category")
          .or(countryPostgrestOr(pillar.countrySlug))
          .eq("status", "published")
          .eq("noindex", false)
          .order("name")
          .limit(24);
        const extra = ((data as RecipeRow[]) || []).filter((r) => !rows.some((x) => x.id === r.id));
        rows = [...rows, ...extra].slice(0, 24);
      } else if (rows.length < 8 && pillar.countrySlugs?.length) {
        const orFilter = pillar.countrySlugs
          .map((slug) => countryPostgrestOr(slug))
          .filter(Boolean)
          .join(",");
        if (orFilter) {
          const { data } = await supabase
            .from("recipes")
            .select("id,name,slug,image_url,brief_description,country,category")
            .or(orFilter)
            .eq("status", "published")
            .eq("noindex", false)
            .order("name")
            .limit(24);
          const extra = ((data as RecipeRow[]) || []).filter((r) => !rows.some((x) => x.id === r.id));
          rows = [...rows, ...extra].slice(0, 24);
        }
      } else if (rows.length < 8 && pillar.categoryNeedles?.length) {
        const orFilter = pillar.categoryNeedles
          .map((needle) => `category.ilike.%${needle.replace(/[%_,]/g, "")}%`)
          .join(",");
        const { data } = await supabase
          .from("recipes")
          .select("id,name,slug,image_url,brief_description,country,category")
          .or(orFilter)
          .or("is_african.eq.true,continent.eq.Africa")
          .eq("status", "published")
          .eq("noindex", false)
          .order("name")
          .limit(24);
        const extra = ((data as RecipeRow[]) || []).filter((r) => !rows.some((x) => x.id === r.id));
        rows = [...rows, ...extra].slice(0, 24);
      } else if (rows.length < 8 && pillar.dietTag) {
        const { data } = await supabase
          .from("recipes")
          .select("id,name,slug,image_url,brief_description,country,category,dietary_tags,ingredients")
          .contains("dietary_tags", [pillar.dietTag])
          .or("is_african.eq.true,continent.eq.Africa")
          .eq("status", "published")
          .eq("noindex", false)
          .order("name")
          .limit(48);
        // The label alone is not proof: skip recipes whose ingredients contradict it.
        const extra = ((data as RecipeRow[]) || []).filter(
          (r) => !rows.some((x) => x.id === r.id) && !dietLabelConflict(pillar.dietTag, r)
        );
        rows = [...rows, ...extra].slice(0, 24);
      } else if (rows.length < 8) {
        const { data } = await supabase
          .from("recipes")
          .select("id,name,slug,image_url,brief_description,country,category")
          .or("is_african.eq.true,continent.eq.Africa")
          .eq("status", "published")
          .eq("noindex", false)
          .order("name")
          .limit(16);
        const extra = ((data as RecipeRow[]) || []).filter((r) => !rows.some((x) => x.id === r.id));
        rows = [...rows, ...extra].slice(0, 24);
      }

      // Prefer featured order
      rows.sort((a, b) => {
        const ai = pillar.featuredSlugs?.indexOf(a.slug) ?? -1;
        const bi = pillar.featuredSlugs?.indexOf(b.slug) ?? -1;
        if (ai === -1 && bi === -1) return a.name.localeCompare(b.name);
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });

      if (!cancelled) {
        setRecipes(rows);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pillar]);

  if (!pillar) return <NotFound />;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={pillar.title}
        description={pillar.description}
        keywords={pillar.keywords}
        canonical={`https://www.ladhaquest.com${pillar.path}`}
      />
      <FaqSchema faqs={pillar.faqs} idKey={pillar.path} />
      {isDatedArticle(pillar.path) && <ArticleSchema path={pillar.path} headline={pillar.h1} description={pillar.description} />}
      <Navigation />
      <main className="pt-20 pb-16">
        <div className="container mx-auto max-w-4xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Recipes", href: "/recipe-index" },
              { label: pillar.h1 },
            ]}
          />

          <header className="mb-8">
            <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">{pillar.h1}</h1>
            <p className="mb-4 rounded-md border border-primary/20 bg-primary/5 p-4 text-base leading-relaxed text-foreground sm:text-lg">
              {pillar.directAnswer}
            </p>
            <p className="text-muted-foreground leading-relaxed">{pillar.intro}</p>
            {isDatedArticle(pillar.path) && <UpdatedDate path={pillar.path} className="mt-3 text-sm text-muted-foreground" />}
          </header>

          {pillar.sections.map((section) => (
            <section key={section.heading} className="mb-8">
              <h2 className="mb-3 text-xl font-semibold sm:text-2xl">{section.heading}</h2>
              {section.paragraphs.map((p) => (
                <p key={p.slice(0, 48)} className="mb-3 text-muted-foreground leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}

          <section className="mb-10">
            <h2 className="mb-4 text-xl font-semibold sm:text-2xl">Featured recipes</h2>
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-28 w-full" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {recipes.map((r) => (
                  <Link
                    key={r.id}
                    to={`/recipe/${canonicalRecipeSlug(r.slug)}`}
                    className="flex gap-3 rounded-lg border p-3 transition-colors hover:border-primary/50"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                      <RecipeImagePlaceholder
                        name={r.name}
                        country={r.country || undefined}
                        imageUrl={r.image_url}
                        className="h-20 w-20"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {r.name}{" "}
                        {featured.has(r.slug) && (
                          <Badge variant="secondary" className="ml-1 align-middle text-[10px]">
                            Featured
                          </Badge>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{r.country || r.category}</p>
                      {r.brief_description && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {r.brief_description}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {pillar.faqs.length > 0 && (
            <Card className="mb-10">
              <CardHeader>
                <CardTitle>Frequently asked questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {pillar.faqs.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-medium">{f.q}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{f.a}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <section className="mb-8 grid gap-6 sm:grid-cols-2">
            {pillar.relatedCountries && pillar.relatedCountries.length > 0 && (
              <div>
                <h2 className="mb-3 text-lg font-semibold">Country food guides</h2>
                <ul className="space-y-2">
                  {pillar.relatedCountries.map((l) => (
                    <li key={l.href}>
                      <Link to={l.href} className="text-primary hover:underline">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {pillar.relatedPillars && pillar.relatedPillars.length > 0 && (
              <div>
                <h2 className="mb-3 text-lg font-semibold">Related guides</h2>
                <ul className="space-y-2">
                  {pillar.relatedPillars.map((l) => (
                    <li key={l.href}>
                      <Link to={l.href} className="text-primary hover:underline">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <RelatedLinks path={pillar.path} className="mb-8" />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SeoPillar;
