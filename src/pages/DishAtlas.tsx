import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqSchema } from "@/components/seo/FaqSchema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import RecipeImagePlaceholder from "@/components/RecipeImagePlaceholder";
import { getCountryFlag } from "@/utils/countryFlags";
import { ATLAS_FAQS, ATLAS_SEO, ATLAS_WINNER_CLUSTERS } from "@/lib/atlasSeo";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";
import { toCanonicalUrl } from "@/lib/recipeSeoOverrides";
import { Star, Trophy, Soup, Globe2, Map as MapIcon, HelpCircle, Sparkles, Search, X } from "lucide-react";

interface AtlasRecipe {
  id: string;
  name: string;
  slug: string | null;
  country: string;
  continent: string | null;
  category: string | null;
  summary: string | null;
  tags: string[] | null;
  image_url: string | null;
  cultural_significance?: string | null;
  rating?: number;
  reviews?: number;
  score?: number;
}

const toSlug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/**
 * Iconic dishes that any credible African food atlas has to rank highly,
 * independent of how many reader reviews we have collected so far.
 */
const ICONIC = [
  "jollof", "injera", "doro wat", "tagine", "couscous", "bobotie", "fufu", "egusi",
  "suya", "bunny chow", "chapati", "ugali", "nyama choma", "biltong", "braai",
  "pap", "shakshuka", "harira", "pastilla", "bastila", "koshari", "ful medames",
  "thieboudienne", "yassa", "maafe", "mafe", "waakye", "banku", "kelewele",
  "kenkey", "moi moi", "akara", "puff puff", "muamba", "matoke", "pilau",
  "sukuma", "boerewors", "malva", "melktert", "chakalaka", "samp", "mandazi",
  "zigni", "kitfo", "shiro", "brik", "merguez", "mechoui", "seswaa", "nshima",
  "sadza", "cachupa", "romazava", "poulet dg", "ndole", "attieke", "kedjenou",
  "mafé", "chin chin", "bissap", "palm wine", "rooibos", "amasi",
  // Week 3–4 GSC winners + cluster anchors
  "katapa", "mahamri", "bonbon coco", "bonbon", "mofo anana", "lumanda",
  "urojo", "chiponde", "feuille", "manioc",
  "cachupa", "djagacida", "fruta pão", "cabidela", "liberian jollof", "bourgeois",
  "vindaye", "gateau patate", "achard", "pweza", "zanzibar", "urojo",
];

function clusterHref(slug: string) {
  return slug.startsWith("/") ? slug : `/recipe/${canonicalRecipeSlug(slug)}`;
}

const iconicBoost = (name: string) => {
  const n = name.toLowerCase();
  return ICONIC.some((k) => n.includes(k)) ? 3 : 0;
};

/** Stable pseudo-random tiebreaker so equal-scoring dishes aren't alphabetical. */
const stableJitter = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return (h % 1000) / 1000;
};

/** Authenticity + popularity blend used for atlas rankings. */
const scoreOf = (r: AtlasRecipe) => {
  const reviews = r.reviews || 0;
  const rating = r.rating || 0;
  const popularity = rating * Math.min(1, Math.log10(reviews + 1) / 1.5);
  const depth =
    (r.summary && r.summary.length > 120 ? 1 : 0) +
    (r.image_url ? 1 : 0) +
    Math.min(1, (r.tags?.length || 0) / 4);
  return popularity * 1.2 + depth + iconicBoost(r.name) + stableJitter(r.name + r.country) * 0.9;
};


interface AtlasList {
  id: string;
  label: string;
  icon: typeof Trophy;
  limit: number;
  blurb: string;
  filter: (r: AtlasRecipe) => boolean;
  diversify?: boolean;
}

const LISTS: AtlasList[] = [
  {
    id: "top50",
    label: "Top 50 African Dishes",
    icon: Trophy,
    limit: 50,
    blurb:
      "Ranked by reader ratings blended with authenticity depth — cultural provenance, documented history and verified imagery.",
    filter: (r: AtlasRecipe) => (r.continent || "Africa") === "Africa",
  },
  {
    id: "stews",
    label: "Best Stews & Soups",
    icon: Soup,
    limit: 40,
    blurb:
      "Africa's slow-built sauces, groundnut stews, pepper soups and braises — the backbone of the continent's home cooking.",
    filter: (r: AtlasRecipe) =>
      /stew|soup|sauce|braise|curry|pot|bean/i.test(
        `${r.name} ${r.category || ""} ${(r.tags || []).join(" ")}`
      ),
  },
  {
    id: "100foods",
    label: "100 Foods to Try in Africa",
    icon: Globe2,
    limit: 100,
    blurb:
      "A one-per-dish bucket list spread across as many countries as possible, so no single cuisine dominates the run.",
    filter: () => true,
    diversify: true,
  },
];

const DishAtlas = () => {
  const [recipes, setRecipes] = useState<AtlasRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    (async () => {
      const rows: AtlasRecipe[] = [];
      const PAGE = 1000;
      for (let from = 0; from < 6000; from += PAGE) {
        const { applyPublicRecipeGate } = await import("@/lib/recipe-lifecycle");
        const { data, error } = await applyPublicRecipeGate(
          supabase
            .from("recipes")
            .select("id,name,slug,country,continent,category,summary,tags,image_url")
            .or("is_african.eq.true,continent.eq.Africa")
        )
          .not("country", "is", null)
          .range(from, from + PAGE - 1);
        if (error || !data || data.length === 0) break;
        rows.push(...(data as unknown as AtlasRecipe[]));
        if (data.length < PAGE) break;
      }

      const { data: ratings } = await supabase
        .from("recipe_ratings_summary")
        .select("recipe_id,average_rating,total_reviews");
      const rmap = new Map<string, { rating: number; reviews: number }>();
      (ratings || []).forEach((x) => {
        if (x.recipe_id)
          rmap.set(x.recipe_id, {
            rating: Number(x.average_rating) || 0,
            reviews: Number(x.total_reviews) || 0,
          });
      });

      const enriched = rows.map((r) => {
        const m = rmap.get(r.id);
        const withRating = { ...r, rating: m?.rating || 0, reviews: m?.reviews || 0 };
        return { ...withRating, score: scoreOf(withRating) };
      });
      setRecipes(enriched);
      setLoading(false);
    })();
  }, []);

  const searchResults = useMemo(() => {
    if (!deferredQuery) return [];
    const tokens = deferredQuery.split(/\s+/).filter(Boolean);
    return recipes
      .filter((r) => {
        const hay = [
          r.name,
          r.country,
          r.category || "",
          r.summary || "",
          ...(r.tags || []),
        ]
          .join(" ")
          .toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .sort(
        (a, b) =>
          (b.score || 0) - (a.score || 0) || a.name.localeCompare(b.name)
      )
      .slice(0, 80);
  }, [recipes, deferredQuery]);

  const ranked = useMemo(() => {
    const out: Record<string, AtlasRecipe[]> = {};
    for (const list of LISTS) {
      const pool = recipes
        .filter(list.filter)
        .sort((a, b) => (b.score || 0) - (a.score || 0) || a.name.localeCompare(b.name));
      if (list.diversify) {
        const perCountry = new Map<string, number>();
        const picked: AtlasRecipe[] = [];
        for (const cap of [1, 2, 4]) {
          for (const r of pool) {
            if (picked.length >= list.limit) break;
            if (picked.includes(r)) continue;
            const n = perCountry.get(r.country) || 0;
            if (n >= cap) continue;
            perCountry.set(r.country, n + 1);
            picked.push(r);
          }
        }
        out[list.id] = picked;
      } else {
        out[list.id] = pool.slice(0, list.limit);
      }
    }
    return out;
  }, [recipes]);

  const renderDishCard = (r: AtlasRecipe, rank?: number) => (
    <Link key={r.id} to={`/recipe/${canonicalRecipeSlug(r.slug || toSlug(r.name))}`}>
      <Card className="h-full group overflow-hidden hover:shadow-warm transition-all">
        <div className="flex">
          <div className="w-24 shrink-0 relative">
            <RecipeImagePlaceholder
              name={r.name}
              country={r.country}
              imageUrl={r.image_url}
              className="w-full h-full"
            />
            {typeof rank === "number" ? (
              <span className="absolute top-1 left-1 text-xs font-bold bg-background/90 rounded px-1.5">
                #{rank}
              </span>
            ) : null}
          </div>
          <CardContent className="p-3 flex-1 min-w-0">
            <h2 className="font-semibold text-sm leading-tight truncate group-hover:text-primary transition-colors">
              {r.name}
            </h2>
            <p className="text-xs text-muted-foreground mb-2">
              {getCountryFlag(r.country)} {r.country}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              {r.reviews ? (
                <span className="text-xs flex items-center gap-1">
                  <Star className="w-3 h-3 text-primary fill-primary" />
                  {r.rating?.toFixed(1)} ({r.reviews})
                </span>
              ) : null}
              {r.summary && r.summary.length > 120 && (
                <Badge variant="secondary" className="text-[10px]">
                  Full entry
                </Badge>
              )}
            </div>
          </CardContent>
        </div>
      </Card>
    </Link>
  );

  const itemListJsonLd = useMemo(() => {
    const top = ranked["top50"] || [];
    if (top.length === 0) return null;
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Top 50 African Dishes",
      itemListElement: top.map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: r.name,
        url: toCanonicalUrl(`/recipe/${canonicalRecipeSlug(r.slug || toSlug(r.name))}`),
      })),
    };
  }, [ranked]);

  return (
    <div className="min-h-screen">
      <PageMeta
        title={ATLAS_SEO.title}
        description={ATLAS_SEO.description}
        keywords={ATLAS_SEO.keywords}
        canonical={toCanonicalUrl("/atlas")}
      />
      <FaqSchema faqs={ATLAS_FAQS} idKey="atlas" />
      {itemListJsonLd && (
        <script type="application/ld+json">{JSON.stringify(itemListJsonLd)}</script>
      )}
      <Navigation />

      <main className="pt-20 pb-16">
        <div className="container mx-auto px-6">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Food Atlas" }]} />
          <header className="mb-8">
            <h1 className="text-4xl font-bold mb-2">{ATLAS_SEO.h1}</h1>
            <p className="text-muted-foreground max-w-2xl">
              Ranked lists of Africa’s landmark dishes, plus curated clusters around recipes
              cooks already find on search — cassava-leaf stews, East African street breads,
              and Malagasy snacks — scored with authenticity depth and reader ratings.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to="/countries">Browse by country</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/coverage">Verify recipe counts</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/best">Best African dishes</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/cite">Cite LadhaQuest</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/pantry">Cook from pantry</Link>
              </Button>
            </div>
          </header>

          <section className="mb-10" aria-label="Search African dishes">
            <label htmlFor="atlas-dish-search" className="sr-only">
              Search dishes across the continent
            </label>
            <div className="relative max-w-2xl">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="atlas-dish-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all African dishes — name, country, or ingredient…"
                className="h-12 pl-10 pr-10 text-base"
                autoComplete="off"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => setQuery("")}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            {!loading && deferredQuery ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {searchResults.length === 0
                  ? `No dishes match “${query.trim()}”.`
                  : `${searchResults.length}${searchResults.length >= 80 ? "+" : ""} dish${searchResults.length === 1 ? "" : "es"} across the continent`}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                {loading
                  ? "Loading the continent’s dishes…"
                  : `Search ${recipes.length.toLocaleString()} African dishes by name, country, or tag.`}
              </p>
            )}
          </section>

          {deferredQuery ? (
            <section className="mb-12" aria-live="polite">
              {loading ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-40 w-full" />
                  ))}
                </div>
              ) : searchResults.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {searchResults.map((r) => renderDishCard(r))}
                </div>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="py-10 text-center text-muted-foreground">
                    Try another spelling, a country (e.g. Ethiopia), or a staple like injera or jollof.
                  </CardContent>
                </Card>
              )}
            </section>
          ) : null}

          {!deferredQuery ? (
          <>
          <section className="mb-10" aria-labelledby="winner-clusters-heading">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h2 id="winner-clusters-heading" className="text-xl font-semibold">
                Start with dishes that already convert
              </h2>
            </div>
            <p className="mb-6 max-w-3xl text-sm text-muted-foreground">
              Three topical clusters built from LadhaQuest’s strongest search recipes. Open the
              winner, then explore related dishes in the same culinary family.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              {ATLAS_WINNER_CLUSTERS.map((cluster) => (
                <Card key={cluster.id} className="h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{cluster.title}</CardTitle>
                    <p className="text-sm text-muted-foreground">{cluster.blurb}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button asChild variant="default" className="w-full justify-start">
                      <Link to={clusterHref(cluster.winner.slug)}>
                        Cook {cluster.winner.label}
                      </Link>
                    </Button>
                    <ul className="space-y-1.5">
                      {cluster.satellites.map((s) => (
                        <li key={s.slug}>
                          <Link
                            to={clusterHref(s.slug)}
                            className="text-sm font-medium text-primary hover:underline"
                          >
                            {s.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {cluster.hubs.map((h) => (
                        <Button key={h.slug} asChild variant="outline" size="sm" className="h-8">
                          <Link to={clusterHref(h.slug)}>{h.label}</Link>
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))}
            </div>
          ) : (
            <Tabs defaultValue="top50">
              <TabsList className="mb-6 flex-wrap h-auto">
                {LISTS.map((l) => (
                  <TabsTrigger key={l.id} value={l.id} className="gap-2">
                    <l.icon className="w-4 h-4" />
                    {l.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {LISTS.map((l) => (
                <TabsContent key={l.id} value={l.id}>
                  <p className="text-sm text-muted-foreground mb-6 max-w-3xl">{l.blurb}</p>
                  <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(ranked[l.id] || []).map((r, i) => (
                      <li key={r.id}>{renderDishCard(r, i + 1)}</li>
                    ))}
                  </ol>
                </TabsContent>
              ))}
            </Tabs>
          )}
          </>
          ) : null}

          <section className="mt-12" aria-labelledby="atlas-faq-heading">
            <Card>
              <CardHeader>
                <CardTitle id="atlas-faq-heading" className="flex items-center gap-2 text-lg">
                  <HelpCircle className="h-5 w-5 text-primary" />
                  Food Atlas FAQ
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="multiple" className="w-full">
                  {ATLAS_FAQS.map((item, i) => (
                    <AccordionItem key={i} value={`atlas-faq-${i}`}>
                      <AccordionTrigger className="text-left text-sm sm:text-base">
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </section>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="default">
              <Link to="/cuisine-map">
                <MapIcon className="mr-2 h-4 w-4" />
                Open the cuisine map
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/countries">Browse by country</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/recipe-index">Full recipe index</Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default DishAtlas;
