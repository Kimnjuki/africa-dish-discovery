import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, TrendingUp, Flame, Zap, ChefHat } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import RecipeImagePlaceholder from "./RecipeImagePlaceholder";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";

interface TrendingRecipe {
  id: string;
  name: string;
  slug?: string | null;
  country: string;
  summary?: string;
  prep_time?: number;
  cook_time?: number;
  difficulty?: string;
  image_url?: string;
  category?: string;
  continent?: string;
  tags?: string[];
  is_african?: boolean | null;
}

type FilterTab = "trending" | "quick" | "seasonal" | "new";

const TrendingRecipes = () => {
  const [recipes, setRecipes] = useState<TrendingRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>("trending");
  const navigate = useNavigate();

  useEffect(() => {
    fetchRecipes(activeTab);
  }, [activeTab]);

  const fetchRecipes = async (tab: FilterTab) => {
    setLoading(true);
    try {
      // Africa-first surface: avoid newest Global imports dominating the homepage.
      // Use a single .or() — PostgREST only keeps one `or` param.
      const africa = "is_african.eq.true,continent.eq.Africa";
      let query = supabase
        .from("recipes")
        .select(
          "id, name, slug, country, summary, prep_time, cook_time, difficulty, image_url, category, continent, tags, is_african"
        )
        // Public recipes only: hidden ones and drafts must not reach the homepage.
        .eq("status", "published")
        .eq("noindex", false)
        .not("image_url", "is", null);

      switch (tab) {
        case "trending":
        case "new":
          query = query.or(africa).order("created_at", { ascending: false }).limit(8);
          break;
        case "quick":
          query = query
            .or(africa)
            .lte("cook_time", 25)
            .order("cook_time", { ascending: true })
            .limit(8);
          break;
        case "seasonal":
          query = query
            .or(africa)
            .ilike("category", "%stew%")
            .limit(8);
          break;
      }

      const { data, error } = await query;
      if (error) throw error;
      setRecipes(data || []);
    } catch (error) {
      console.error("Error fetching trending recipes:", error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "trending" as FilterTab, label: "Trending Now", icon: TrendingUp },
    { id: "quick" as FilterTab, label: "Under 30 Min", icon: Zap },
    { id: "seasonal" as FilterTab, label: "Seasonal Picks", icon: Flame },
    { id: "new" as FilterTab, label: "Just Added", icon: ChefHat },
  ];

  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-6">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-destructive/10 border border-destructive/20 rounded-full px-4 py-2 mb-4">
            <TrendingUp className="w-4 h-4 text-destructive" />
            <span className="text-sm font-medium text-destructive">What's Hot</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Discover What's <span className="text-gradient">Cooking</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Explore trending African recipes, quick weeknight meals, and seasonal favorites from across the continent.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
              className="rounded-full gap-2"
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Recipe Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-t-lg" />
                <CardContent className="p-3">
                  <div className="h-4 bg-muted rounded mb-2" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recipes.slice(0, 8).map((recipe, index) => {
              const href = recipe.slug ? `/recipe/${canonicalRecipeSlug(recipe.slug)}` : "/recipe-index";
              return (
                <Link key={recipe.id} to={href} className="block group">
                  <Card className="hover:shadow-warm transition-all duration-300 overflow-hidden h-full">
                    <div className="relative aspect-square overflow-hidden">
                      <RecipeImagePlaceholder
                        name={recipe.name}
                        country={recipe.country}
                        imageUrl={recipe.image_url}
                        className="w-full h-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                      {activeTab === "trending" && index < 3 && (
                        <div className="absolute top-2 left-2 w-7 h-7 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs font-bold">
                          #{index + 1}
                        </div>
                      )}

                      {(recipe.prep_time || 0) + (recipe.cook_time || 0) <= 30 && (
                        <Badge className="absolute top-2 right-2 bg-primary/90 text-primary-foreground text-xs gap-1">
                          <Zap className="w-3 h-3" />
                          Quick
                        </Badge>
                      )}

                      <div className="absolute bottom-0 left-0 right-0 p-3">
                        <h3 className="text-white font-semibold text-sm line-clamp-2 drop-shadow-lg">
                          {recipe.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-white/80 text-xs">{recipe.country}</span>
                          {(recipe.prep_time || recipe.cook_time) && (
                            <span className="text-white/80 text-xs flex items-center gap-0.5">
                              <Clock className="w-3 h-3" />
                              {(recipe.prep_time || 0) + (recipe.cook_time || 0)}m
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}

        <div className="text-center mt-8">
          <Button variant="outline" size="lg" onClick={() => navigate('/recipes')} className="rounded-full">
            View All Recipes
          </Button>
        </div>
      </div>
    </section>
  );
};

export default TrendingRecipes;
