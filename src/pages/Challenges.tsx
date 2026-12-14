import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { getActiveChallenges, type SeasonalChallenge } from "@/data/seasonalChallenges";
import { track, EVENTS } from "@/lib/analytics";
import { Trophy, Stamp } from "lucide-react";

type StampLite = {
  dish_id: string;
  dishes: { slug: string | null; country: string | null; name: string | null } | null;
};

function progressForChallenge(challenge: SeasonalChallenge, stamps: StampLite[]) {
  const featured = new Set(challenge.featuredSlugs);
  const matched = stamps.filter((s) => {
    const slug = s.dishes?.slug;
    return slug && featured.has(slug);
  });
  const uniqueSlugs = new Set(matched.map((s) => s.dishes?.slug).filter(Boolean));
  return {
    count: uniqueSlugs.size,
    done: uniqueSlugs.size >= challenge.goalCount,
  };
}

const Challenges = () => {
  const challenges = useMemo(() => getActiveChallenges(), []);
  const [stamps, setStamps] = useState<StampLite[]>([]);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    track(EVENTS.CHALLENGE_LIST_VIEW, { count: challenges.length });
    let cancelled = false;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!user) {
        setAuthed(false);
        return;
      }
      setAuthed(true);
      const { data } = await supabase
        .from("user_passport_stamps")
        .select("dish_id,dishes(slug,country,name)")
        .eq("user_id", user.id);
      if (!cancelled) setStamps((data as unknown as StampLite[]) || []);
    })();
    return () => {
      cancelled = true;
    };
  }, [challenges.length]);

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Cooking Challenges | LadhaQuest"
        description="Seasonal African cooking challenges — cook featured dishes in Cook Mode, earn passport stamps, and unlock starter badges."
        canonical="https://www.ladhaquest.com/challenges"
      />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Challenges" },
          ]}
        />
        <div className="mb-6 flex items-start gap-3">
          <div className="mt-1 rounded-full bg-primary/10 p-2">
            <Trophy className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Seasonal challenges</h1>
            <p className="mt-2 text-muted-foreground leading-relaxed">
              Finish featured recipes in Cook Mode to earn passport stamps. Hit the goal to unlock
              the challenge badge. Progress syncs when you are signed in.
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/passport">
              <Stamp className="mr-2 h-4 w-4" />
              View passport
            </Link>
          </Button>
          {!authed && (
            <Button asChild size="sm">
              <Link to="/auth">Sign in to track progress</Link>
            </Button>
          )}
        </div>

        {challenges.length === 0 ? (
          <Card>
            <CardContent className="space-y-4 pt-6 text-sm text-muted-foreground">
              <p>
                Seasonal challenge dates rotate through the year. While the next wave is being
                scheduled, keep cooking featured African recipes and collect passport stamps — your
                progress still counts toward future challenge badges.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link to="/recipes">Browse recipes</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/passport">Open passport</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/country/nigeria">Nigeria guides</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {challenges.map((challenge) => {
              const progress = progressForChallenge(challenge, stamps);
              return (
                <Card key={challenge.id}>
                  <CardHeader className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-xl">{challenge.title}</CardTitle>
                      <Badge variant={progress.done ? "default" : "secondary"}>
                        {progress.done ? "Completed" : challenge.badgeLabel}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {challenge.description}
                    </p>
                    <p className="text-sm font-medium">
                      Progress: {Math.min(progress.count, challenge.goalCount)} /{" "}
                      {challenge.goalCount}
                      {challenge.regionHint ? ` · ${challenge.regionHint}` : ""}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Featured recipes
                      </h3>
                      <ul className="flex flex-wrap gap-2">
                        {challenge.featuredSlugs.map((slug) => (
                          <li key={slug}>
                            <Button asChild variant="outline" size="sm">
                              <Link
                                to={`/recipe/${slug}`}
                                onClick={() =>
                                  track(EVENTS.CHALLENGE_RECIPE_CLICK, {
                                    challenge_id: challenge.id,
                                    slug,
                                  })
                                }
                              >
                                {slug.replace(/-/g, " ")}
                              </Link>
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                      {challenge.howto.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Challenges;
