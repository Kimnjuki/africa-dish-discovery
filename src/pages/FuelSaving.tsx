import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { FUEL_METHODS, FUEL_SAVER_RECIPES } from "@/data/fuelSavingGuides";
import { Flame } from "lucide-react";
import { canonicalRecipeSlug } from "@/lib/recipeSlugAliases.mjs";

const FuelSaving = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Fuel-Saving & Low-Tech African Cooking | LadhaQuest"
        description="Cook African food with less fuel: retained-heat/haybox, pressure cooking, solar, efficient charcoal, and one-pot methods with practical tips."
        keywords="fuel saving cooking, haybox cooker, low tech cooking, pressure cooker African recipes, charcoal efficient cooking"
        canonical="https://www.ladhaquest.com/fuel-saving-cooking"
      />
      <Navigation />
      <main className="container mx-auto max-w-4xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Fuel-saving cooking" },
          ]}
        />
        <header className="mb-10">
          <h1 className="mb-3 flex items-center gap-3 text-3xl font-bold sm:text-4xl">
            <Flame className="h-9 w-9 text-primary" />
            Fuel-saving & low-tech cooking
          </h1>
          <p className="mb-4 rounded-md border border-primary/20 bg-primary/5 p-4 leading-relaxed">
            A LadhaQuest differentiator: authentic African recipes paired with energy-aware methods
            for charcoal, wood, gas, solar, and retained-heat kitchens — especially useful where fuel
            is costly or intermittent.
          </p>
          <p className="text-muted-foreground">
            Use these methods with stews, beans, rice, and swallows. Pair with the{" "}
            <Link to="/academy" className="text-primary hover:underline">
              Cooking Academy
            </Link>{" "}
            heat lesson for stove-specific tips.
          </p>
        </header>

        <div className="mb-12 space-y-6">
          {FUEL_METHODS.map((m) => (
            <section key={m.id} className="rounded-lg border p-5">
              <h2 className="mb-2 text-xl font-semibold">{m.label}</h2>
              <p className="mb-3 text-muted-foreground">{m.blurb}</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {m.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section>
          <h2 className="mb-4 text-xl font-semibold">Fuel-saver recipe starters</h2>
          <ul className="space-y-3">
            {FUEL_SAVER_RECIPES.map((r) => (
              <li key={r.slug} className="flex flex-wrap items-center gap-2">
                <Link to={`/recipe/${canonicalRecipeSlug(r.slug)}`} className="font-medium text-primary hover:underline">
                  {r.label}
                </Link>
                <Badge variant="outline">{r.method}</Badge>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default FuelSaving;
