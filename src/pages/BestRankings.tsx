import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { BEST_LISTS, BEST_METHODOLOGY, BEST_SEO, getBestList } from "@/lib/bestRankings";
import { fetchCountryCoverage, type CountryCoverageRow } from "@/lib/countryCoverage";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";
import { toCanonicalUrl } from "@/lib/recipeSeoOverrides";

const BestRankings = () => {
  const { list: listSlug } = useParams<{ list?: string }>();
  const path = listSlug ? `/best/${listSlug}` : "/best";
  const list = listSlug ? getBestList(path) : null;
  const [cuisines, setCuisines] = useState<CountryCoverageRow[]>([]);
  const [loadingCuisines, setLoadingCuisines] = useState(list?.kind === "cuisines");

  useEffect(() => {
    if (list?.kind !== "cuisines") return;
    let cancelled = false;
    (async () => {
      try {
        const snapshot = await fetchCountryCoverage();
        if (!cancelled) {
          setCuisines([...snapshot.rows].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)));
        }
      } finally {
        if (!cancelled) setLoadingCuisines(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [list?.kind]);

  const seo = list
    ? { title: list.title, description: list.description, keywords: list.keywords, h1: list.h1 }
    : BEST_SEO.hub;

  const itemList = useMemo(() => {
    if (!list) return null;
    if (list.kind === "cuisines") {
      return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: list.h1,
        numberOfItems: cuisines.length,
        itemListElement: cuisines.map((row, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: `${row.name} cuisine`,
          url: `https://www.ladhaquest.com/country/${row.slug}`,
        })),
      };
    }
    const dishes = list.dishes || [];
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: list.h1,
      numberOfItems: dishes.length,
      itemListElement: dishes.map((dish, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${dish.name} (${dish.country})`,
        url: `https://www.ladhaquest.com/recipe/${canonicalRecipeSlug(dish.slug)}`,
      })),
    };
  }, [list, cuisines]);

  if (listSlug && !list) return <Navigate to="/best" replace />;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={seo.title}
        description={seo.description}
        keywords={seo.keywords}
        canonical={toCanonicalUrl(path)}
      />
      {itemList && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      )}
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Best of Africa", href: "/best" },
            ...(list ? [{ label: list.h1 }] : []),
          ]}
        />
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">{seo.h1}</h1>
        <p className="mb-6 text-muted-foreground leading-relaxed">
          {list ? list.blurb : BEST_SEO.hub.description}
        </p>
        <p className="mb-8 rounded-md border bg-muted/30 p-4 text-sm leading-relaxed text-muted-foreground">
          {BEST_METHODOLOGY} Cite these lists with the recommended anchors on{" "}
          <Link to="/cite" className="text-primary hover:underline">
            /cite
          </Link>
          .
        </p>

        {!list && (
          <ul className="space-y-3">
            {BEST_LISTS.map((entry) => (
              <li key={entry.path}>
                <Link to={entry.path} className="block rounded-lg border p-4 hover:border-primary/50">
                  <span className="font-semibold text-primary">{entry.h1}</span>
                  <p className="mt-1 text-sm text-muted-foreground">{entry.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {list?.kind === "dishes" && (
          <ol className="space-y-4">
            {(list.dishes || []).map((dish, index) => (
              <li key={dish.slug} className="rounded-lg border p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Rank {index + 1}
                </p>
                <Link
                  to={`/recipe/${canonicalRecipeSlug(dish.slug)}`}
                  className="text-lg font-semibold text-primary hover:underline"
                >
                  {dish.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {dish.country} · {dish.note}
                </p>
              </li>
            ))}
          </ol>
        )}

        {list?.kind === "cuisines" && (
          <div>
            {loadingCuisines ? (
              <p className="text-muted-foreground">Loading live country counts…</p>
            ) : (
              <ol className="space-y-3">
                {cuisines.map((row, index) => (
                  <li key={row.slug} className="flex items-baseline justify-between gap-4 rounded-lg border p-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Rank {index + 1}
                      </p>
                      <Link to={`/country/${row.slug}`} className="font-semibold text-primary hover:underline">
                        {row.flag} {row.name}
                      </Link>
                    </div>
                    <p className="text-sm text-muted-foreground">{row.count} recipes</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {list && (
          <section className="mt-10">
            <h2 className="mb-3 text-lg font-semibold">More rankings</h2>
            <ul className="space-y-2">
              {BEST_LISTS.filter((other) => other.path !== list.path).map((other) => (
                <li key={other.path}>
                  <Link to={other.path} className="text-primary hover:underline">
                    {other.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-10 text-sm text-muted-foreground">
          <Link to="/atlas" className="text-primary hover:underline">
            African Food Atlas
          </Link>
          {" · "}
          <Link to="/coverage" className="text-primary hover:underline">
            Coverage ledger
          </Link>
          {" · "}
          <Link to="/cite" className="text-primary hover:underline">
            Cite LadhaQuest
          </Link>
        </p>
      </main>
      <Footer />
    </div>
  );
};

export default BestRankings;
