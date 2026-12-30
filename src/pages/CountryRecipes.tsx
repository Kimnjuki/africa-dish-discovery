import { useEffect, useMemo, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { CountryGuideSection } from "@/components/country/CountryGuideSection";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Clock, MapPin, Star, Trophy } from "lucide-react";
import { getCountryFlag } from "@/utils/countryFlags";
import { NutritionBadge } from "@/components/NutritionBadge";
import RecipeImagePlaceholder from "@/components/RecipeImagePlaceholder";
import type { IngredientValue } from "@/types/content";
import {
  canonicalCountrySlug,
  countryDisplayName,
  countryPostgrestOr,
} from "@/lib/countryCanonical";
import { countryRecipePillar, countryRegionHubs } from "@/lib/countryRecipePillars";
import { cookMinutes, prepMinutes, totalMinutes } from "@/lib/recipe-time";
import { canonicalRecipeSlug, recipeAliasRedirectTarget } from "@/lib/recipeSlugAliases.mjs";

interface Recipe {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  brief_description: string | null;
  difficulty: string | null;
  category: string | null;
  continent: string | null;
  prep_time: number | null;
  cook_time: number | null;
  prep_time_minutes?: number | null;
  cook_time_minutes?: number | null;
  total_time_minutes?: number | null;
  servings: number | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
  tags: string[] | null;
  ingredients: IngredientValue[] | null;
  summary?: string | null;
  rating?: number;
  reviews?: number;
}

const STOP_WORDS = new Set([
  "cup","cups","tablespoon","tablespoons","teaspoon","teaspoons","gram","grams","g","kg","ml","litre",
  "liter","large","small","medium","fresh","chopped","sliced","diced","ground","to","taste","optional",
  "and","or","of","the","a","for","cut","into","pieces","finely","water","salt","pepper","plus","more",
  "cloves","clove","bunch","pinch","can","cans","tin","tins","peeled","washed","warm","cold","hot",
]);

const ingredientText = (ing: unknown): string => {
  if (!ing) return "";
  if (typeof ing === "string") return ing;
  if (Array.isArray(ing)) return ing.map((item) => ingredientText(item)).join(" ");
  if (typeof ing === "object") {
    const item = ing as { name?: unknown; item?: unknown; ingredient?: unknown; text?: unknown };
    return [item.name, item.item, item.ingredient, item.text]
      .filter((part): part is string => typeof part === "string" && part.length > 0)
      .join(" ");
  }
  return "";
};

const CountryRecipes = () => {
  const { countrySlug } = useParams<{ countrySlug: string }>();
  const canonicalSlug = countrySlug ? canonicalCountrySlug(countrySlug) : null;
  const needsRedirect = !!countrySlug && canonicalSlug !== countrySlug;
  const country = useMemo(
    () => (canonicalSlug ? countryDisplayName(canonicalSlug) : ""),
    [canonicalSlug]
  );
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("");

  useEffect(() => {
    if (!canonicalSlug || needsRedirect) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const { applyPublicRecipeGate } = await import("@/lib/recipe-lifecycle");
      const { data } = await applyPublicRecipeGate(
        supabase
          .from("recipes")
          .select(
            "id,name,slug,image_url,brief_description,summary,difficulty,category,continent,prep_time,cook_time,prep_time_minutes,cook_time_minutes,total_time_minutes,servings,calories,protein,carbs,fats,tags,ingredients"
          )
          .or(countryPostgrestOr(canonicalSlug))
      )
        .order("name")
        .limit(300);

      const rows = ((data as unknown as Recipe[]) || []).filter(
        (r) => r.slug && !recipeAliasRedirectTarget(r.slug) && !r.slug.endsWith("-egypt-mina")
      );
      const ids = rows.map((r) => r.id);
      const ratingMap = new Map<string, { rating: number; reviews: number }>();
      if (ids.length > 0) {
        const { data: ratings } = await supabase
          .from("recipe_ratings_summary")
          .select("recipe_id,average_rating,total_reviews")
          .in("recipe_id", ids.slice(0, 200));
        for (const x of ratings || []) {
          if (x.recipe_id) {
            ratingMap.set(x.recipe_id, {
              rating: Number(x.average_rating) || 0,
              reviews: Number(x.total_reviews) || 0,
            });
          }
        }
      }

      setRecipes(
        rows.map((r) => {
          const m = ratingMap.get(r.id);
          return { ...r, rating: m?.rating || 0, reviews: m?.reviews || 0 };
        })
      );
      setActiveCategory("");
      setLoading(false);
    })();
  }, [canonicalSlug, needsRedirect]);

  const flag = getCountryFlag(country);
  const region = recipes.find(r => r.continent)?.continent || null;

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of recipes) if (r.category) map.set(r.category, (map.get(r.category) || 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [recipes]);

  const pantry = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of recipes) {
      const words = ingredientText(r.ingredients)
        .toLowerCase()
        .replace(/[^a-z\s]/g, " ")
        .split(/\s+/)
        .filter(w => w.length > 3 && !STOP_WORDS.has(w));
      for (const w of new Set(words)) counts.set(w, (counts.get(w) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([w]) => w);
  }, [recipes]);

  const festiveDishes = useMemo(
    () =>
      recipes
        .filter(r =>
          (r.tags || []).some(t =>
            /festive|celebration|holiday|wedding|christmas|eid|ceremon/i.test(t || "")
          )
        )
        .map(r => ({ name: r.name, slug: r.slug })),
    [recipes]
  );

  /** TasteAtlas-style “what should I eat in X?” picks for this country. */
  const signatureDishes = useMemo(() => {
    const scored = recipes.map((r) => {
      const reviews = r.reviews || 0;
      const rating = r.rating || 0;
      const popularity = rating * Math.min(1, Math.log10(reviews + 1) / 1.5);
      const depth =
        ((r.summary || r.brief_description || "").length > 80 ? 1 : 0) +
        (r.image_url ? 1 : 0) +
        (totalMinutes(r) > 0 ? 0.5 : 0) +
        Math.min(1, (r.tags?.length || 0) / 4);
      return { recipe: r, score: popularity * 1.4 + depth };
    });
    return scored
      .sort((a, b) => b.score - a.score || a.recipe.name.localeCompare(b.recipe.name))
      .slice(0, 8)
      .map((s) => s.recipe);
  }, [recipes]);

  const visible = useMemo(
    () => (activeCategory ? recipes.filter(r => r.category === activeCategory) : recipes),
    [recipes, activeCategory]
  );

  // Use ItemList/ListItem — not nested Recipe nodes. Incomplete Recipe entities on
  // country hubs trigger Google enrichment noise (aggregateRating, nutrition, etc.).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${country} Recipes`,
    about: { "@type": "Country", name: country },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: recipes.slice(0, 20).map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: r.name,
        url: `https://www.ladhaquest.com/recipe/${canonicalRecipeSlug(r.slug)}`,
      })),
    },
  };

  if (needsRedirect) {
    return <Navigate to={canonicalSlug ? `/country/${canonicalSlug}` : "/countries"} replace />;
  }

  return (
    <div className="min-h-screen">
      <PageMeta
        title={
          (
            {
              nigeria: "Nigerian Food Guide: Recipes, Staples & Flavours",
              ghana: "Ghanaian Food Guide: Recipes, Staples & Flavours",
              kenya: "Kenyan Food Guide: Ugali, Pilau & Nyama Choma",
              ethiopia: "Ethiopian Food Guide: Injera, Doro Wat & Wot",
              "south-africa": "South African Food Guide: Braai, Bobotie & More",
              egypt: "Egyptian Food Guide: Koshari, Ful & Hawawshi",
              senegal: "Senegalese Food Guide: Thieboudienne & Yassa",
              tanzania: "Tanzanian Food Guide: Pilau, Urojo & Coast Food",
              morocco: "Moroccan Food Guide: Tagine, Couscous & Harira",
              zambia: "Zambian Food Guide: Nshima, Katapa & Relishes",
              cameroon: "Cameroonian Food Guide: Ndolé, Eru & Poulet DG",
              "democratic-republic-of-the-congo": "Congolese Food Guide: Pondu, Kwanga & Moambe",
              "republic-of-the-congo": "Congolese Food Guide: Pondu, Chikwangue & Liboke",
              mali: "Malian Food Guide: Fakoye, Tô & Ataya",
              chad: "Chadian Food Guide: Daraba, Boule & Sahel Stews",
              "burkina-faso": "Burkinabè Food Guide: Tô, Riz Gras & Babenda",
            } as Record<string, string>
          )[canonicalSlug || ""] || `Authentic ${country} Recipes & Food Guide | LadhaQuest`
        }
        description={
          (
            {
              nigeria:
                "Nigerian food guide: jollof, egusi, suya, pepper soup, pantry staples, meal structure, and step-by-step recipes for home and diaspora cooks.",
              ghana:
                "Ghanaian food guide: waakye, banku, groundnut soup, pantry staples, meal structure, and step-by-step recipes for home cooks.",
              kenya:
                "Kenyan food guide: ugali, sukuma wiki, nyama choma, pilau, pantry staples, and step-by-step recipes for home and diaspora cooks.",
              ethiopia:
                "Ethiopian food guide: injera, doro wat, shiro, berbere pantry notes, and step-by-step recipes for fasting and feast days.",
              "south-africa":
                "South African food guide: bobotie, bunny chow, dombolo, braai sides, pantry staples, and home-cook recipes.",
              egypt:
                "Egyptian food guide: koshari, ful medames, hawawshi, pantry staples, and step-by-step recipes for home cooks.",
              senegal:
                "Senegalese food guide: thieboudienne, chicken yassa, pantry staples, and step-by-step West African rice recipes.",
              tanzania:
                "Tanzanian food guide: pilau, urojo, coastal spices, pantry staples, and step-by-step recipes for home cooks.",
              morocco:
                "Moroccan food guide: tagine, couscous, harira, ras el hanout pantry notes, and step-by-step recipes.",
              zambia:
                "Zambian food guide: nshima, katapa, lumanda greens, pantry staples, and step-by-step relish recipes.",
              cameroon:
                "Cameroonian food guide: ndolé, eru, poulet DG, achu, pantry staples, and step-by-step recipes.",
              "democratic-republic-of-the-congo":
                "Congolese food guide: pondu, fufu, kwanga, moambe chicken, pantry staples, and step-by-step recipes.",
              "republic-of-the-congo":
                "Republic of the Congo food guide: pondu, chikwangue, liboke, pantry staples, and step-by-step recipes.",
              mali:
                "Malian food guide: fakoye, tô, peanut stews, ataya, bissap, pantry staples, and step-by-step recipes.",
              chad:
                "Chadian food guide: daraba, boule, okra sauce, pantry staples, and step-by-step Sahel recipes.",
              "burkina-faso":
                "Burkinabè food guide: tô, riz gras, babenda, zoom-koom, pantry staples, and step-by-step recipes.",
            } as Record<string, string>
          )[canonicalSlug || ""] ||
          `Cook authentic ${country} dishes: local names, pantry staples, meal structure, festive food and ${recipes.length}+ step-by-step African recipes on LadhaQuest.`
        }
        canonical={`https://www.ladhaquest.com/country/${canonicalSlug}`}
        noIndex={!loading && recipes.length === 0}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="container mx-auto px-6 py-12 pt-24">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Countries", href: "/countries" },
            ...(region ? [{ label: region, href: `/recipe-index?continent=${encodeURIComponent(region)}` }] : []),
            { label: country },
          ]}
        />
        <Link to="/countries" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" /> All countries
        </Link>
        <header className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold flex items-center gap-3">
            <span className="text-5xl">{flag}</span> {country} Food Guide
          </h1>
          {canonicalSlug && (countryRecipePillar(canonicalSlug) || countryRegionHubs(canonicalSlug).length > 0) && (
            <p className="mt-3 text-sm text-muted-foreground">
              Looking for search-friendly recipe collections?{" "}
              {[
                countryRecipePillar(canonicalSlug),
                ...countryRegionHubs(canonicalSlug),
              ]
                .filter((hub): hub is { path: string; label: string } => Boolean(hub))
                .map((hub, index) => (
                  <span key={hub.path}>
                    {index > 0 ? " · " : null}
                    <Link to={hub.path} className="font-medium text-primary hover:underline">
                      {hub.label}
                    </Link>
                  </span>
                ))}
              {" · "}
              <Link to="/african-staple-foods" className="text-primary hover:underline">
                African staple foods
              </Link>
              {" · "}
              <Link to="/african-diaspora-recipes" className="text-primary hover:underline">
                Diaspora cooking
              </Link>
            </p>
          )}
          <p className="text-muted-foreground mt-2 flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {recipes.length} authentic recipes
            {region ? ` · ${region}` : ""}
          </p>
        </header>

        {!loading && recipes.length > 0 && (
          <CountryGuideSection
            country={country}
            region={region}
            pantry={pantry}
            festiveDishes={festiveDishes}
            recipeCount={recipes.length}
          />
        )}

        {!loading && signatureDishes.length > 0 && (
          <section className="mb-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-semibold">
                  <Trophy className="h-5 w-5 text-primary" />
                  What to eat in {country}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Signature dishes ranked by reader ratings and recipe depth — prep and cook times
                  included for weeknight planning.
                </p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link to="/atlas">Full African rankings</Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {signatureDishes.map((r, i) => {
                const prep = prepMinutes(r);
                const cook = cookMinutes(r);
                const total = totalMinutes(r);
                return (
                  <Link key={r.id} to={`/recipe/${canonicalRecipeSlug(r.slug)}`}>
                    <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
                      <div className="relative">
                        <RecipeImagePlaceholder
                          name={r.name}
                          country={country}
                          imageUrl={r.image_url}
                          className="h-36 w-full"
                        />
                        <span className="absolute left-2 top-2 rounded bg-background/90 px-2 py-0.5 text-xs font-bold">
                          #{i + 1}
                        </span>
                      </div>
                      <CardContent className="p-3">
                        <h3 className="font-semibold leading-snug line-clamp-2">{r.name}</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {r.reviews ? (
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3 w-3 fill-primary text-primary" />
                              {r.rating?.toFixed(1)} ({r.reviews})
                            </span>
                          ) : null}
                          {total > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {prep > 0 && cook > 0
                                ? `${prep}+${cook} min`
                                : `${total} min`}
                            </span>
                          )}
                          {r.difficulty && <Badge variant="outline">{r.difficulty}</Badge>}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              size="sm"
              variant={activeCategory ? "outline" : "default"}
              className="h-7 text-xs"
              onClick={() => setActiveCategory("")}
            >
              All ({recipes.length})
            </Button>
            {categories.map(([c, n]) => (
              <Button
                key={c}
                size="sm"
                variant={activeCategory === c ? "default" : "outline"}
                className="h-7 text-xs"
                onClick={() => setActiveCategory(activeCategory === c ? "" : c)}
              >
                {c} <span className="ml-1.5 opacity-60">{n}</span>
              </Button>
            ))}
          </div>
        )}

        <h2 className="text-2xl font-semibold mb-4">
          {activeCategory ? `${activeCategory} recipes` : `All ${country} recipes`}
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
          </div>
        ) : visible.length === 0 ? (
          <p className="text-muted-foreground">No recipes found for {country} yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map(r => (
              <Link key={r.id} to={`/recipe/${canonicalRecipeSlug(r.slug)}`}>
                <Card className="h-full hover:shadow-md transition-shadow overflow-hidden">
                  <RecipeImagePlaceholder
                    name={r.name}
                    country={country}
                    imageUrl={r.image_url}
                    className="w-full h-48"
                  />
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-lg">{r.name}</h3>
                    {r.brief_description && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{r.brief_description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-1 mt-2">
                      {r.category && <Badge variant="secondary">{r.category}</Badge>}
                      {r.difficulty && <Badge variant="outline">{r.difficulty}</Badge>}
                      <NutritionBadge calories={r.calories ?? undefined} protein={r.protein ?? undefined} carbs={r.carbs ?? undefined} fats={r.fats ?? undefined} />
                    </div>
                    {(totalMinutes(r) > 0 || r.servings || (r.reviews || 0) > 0) && (
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                        {totalMinutes(r) > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {prepMinutes(r) > 0 && cookMinutes(r) > 0
                              ? `${prepMinutes(r)} prep · ${cookMinutes(r)} cook`
                              : `${totalMinutes(r)} min`}
                          </span>
                        )}
                        {r.servings && <span>{r.servings} servings</span>}
                        {(r.reviews || 0) > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3 fill-primary text-primary" />
                            {r.rating?.toFixed(1)}
                          </span>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
        <RelatedLinks path={`/country/${canonicalSlug}`} />
      </main>
      <Footer />
    </div>
  );
};

export default CountryRecipes;
