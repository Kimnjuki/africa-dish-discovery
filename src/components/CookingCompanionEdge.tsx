import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Refrigerator, Sparkles, Trophy, ArrowRight } from "lucide-react";

/**
 * Below-fold competitive positioning: the combo competitors do not combine well —
 * verified country coverage + pantry-aware cooking + AI meal planning + ranked discovery.
 */
export const CookingCompanionEdge = () => {
  const pillars = [
    {
      icon: ShieldCheck,
      title: "Verified 54-country coverage",
      body: "Live recipe counts per country you can audit and download — not a vague catalog headline.",
      href: "/coverage",
      cta: "Open coverage ledger",
    },
    {
      icon: Refrigerator,
      title: "Pantry-aware cooking",
      body: "Match dishes to ingredients you already have, with substitutions for African staples.",
      href: "/pantry",
      cta: "Try pantry matcher",
    },
    {
      icon: Sparkles,
      title: "AI meal planning",
      body: "Plan weeks around your pantry, diet, and country tastes — not generic recipe dumps.",
      href: "/meal-planner",
      cta: "Plan meals",
    },
    {
      icon: Trophy,
      title: "Ranked dish discovery",
      body: "TasteAtlas-style top lists and country “what to eat” picks, grounded in African depth.",
      href: "/atlas",
      cta: "Browse the atlas",
    },
  ];

  return (
    <section className="relative overflow-hidden border-y border-primary/10 bg-gradient-to-br from-amber-50/80 via-background to-orange-50/40 py-16 dark:from-amber-950/20 dark:via-background dark:to-orange-950/10">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, hsl(var(--primary)) 0, transparent 45%), radial-gradient(circle at 80% 60%, hsl(24 70% 40%) 0, transparent 40%)",
        }}
        aria-hidden
      />
      <div className="container relative mx-auto px-4 sm:px-6">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-2 text-sm font-semibold tracking-wide text-primary">
            Pan-African cooking companion
          </p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            More than the largest recipe list
          </h2>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Other atlases match breadth or rankings. LadhaQuest combines verified country depth,
            pantry intelligence, and AI planning so you can decide what to cook — tonight.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <article
              key={p.href}
              className="flex h-full flex-col rounded-2xl border border-border/50 bg-background/80 p-5 backdrop-blur-sm transition-colors hover:border-primary/30"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <p.icon className="h-5 w-5 text-primary" aria-hidden />
              </div>
              <h3 className="mb-2 font-semibold">{p.title}</h3>
              <p className="mb-4 flex-1 text-sm text-muted-foreground leading-relaxed">{p.body}</p>
              <Link
                to={p.href}
                className="inline-flex items-center text-sm font-medium text-primary hover:underline"
              >
                {p.cta}
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild variant="hero" size="lg">
            <Link to="/cooking-companion">See our competitive edge</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/coverage">Verify our catalog</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/countries">Explore by country</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CookingCompanionEdge;
