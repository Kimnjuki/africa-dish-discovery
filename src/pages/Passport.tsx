import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Stamp, MapPin } from "lucide-react";

type StampRow = {
  id: string;
  earned_at: string | null;
  dish_id: string;
  dishes: {
    id: string;
    name: string | null;
    slug: string | null;
    country: string | null;
  } | null;
};

const Passport = () => {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [stamps, setStamps] = useState<StampRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!user) {
        setAuthed(false);
        setStamps([]);
        setLoading(false);
        return;
      }
      setAuthed(true);
      const { data, error: qErr } = await supabase
        .from("user_passport_stamps")
        .select("id,earned_at,dish_id,dishes(id,name,slug,country)")
        .eq("user_id", user.id)
        .order("earned_at", { ascending: false });
      if (cancelled) return;
      if (qErr) {
        setError(qErr.message);
        setStamps([]);
      } else {
        setStamps((data as unknown as StampRow[]) || []);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const countries = new Set(
    stamps.map((s) => s.dishes?.country).filter((c): c is string => Boolean(c))
  );

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Cooking Passport | LadhaQuest"
        description="Collect passport stamps when you finish African dishes in Cook Mode — track countries and dishes you have cooked."
        canonical="https://www.ladhaquest.com/passport"
        noIndex
      />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Passport" }]} />
        <div className="mb-6 flex items-start gap-3">
          <div className="mt-1 rounded-full bg-primary/10 p-2">
            <Stamp className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Cooking passport</h1>
            <p className="mt-2 text-muted-foreground leading-relaxed">
              Finish a dish in Cook Mode to earn a stamp. Stamps celebrate dishes you actually cooked
              — not empty checkboxes. Join a{" "}
              <Link to="/challenges" className="text-primary hover:underline">
                seasonal challenge
              </Link>{" "}
              to unlock badges.
            </p>
          </div>
        </div>

        {loading && <p className="text-muted-foreground">Loading your stamps…</p>}

        {!loading && !authed && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Sign in to collect stamps</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Passport stamps sync to your account when you complete Cook Mode while signed in.
              </p>
              <Button asChild>
                <Link to="/auth">Sign in</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && authed && error && (
          <p className="text-sm text-destructive">Could not load stamps: {error}</p>
        )}

        {!loading && authed && !error && (
          <>
            <div className="mb-6 flex flex-wrap gap-2">
              <Badge variant="secondary">{stamps.length} dish stamp{stamps.length === 1 ? "" : "s"}</Badge>
              <Badge variant="outline" className="gap-1">
                <MapPin className="h-3 w-3" />
                {countries.size} countr{countries.size === 1 ? "y" : "ies"}
              </Badge>
            </div>

            {stamps.length === 0 ? (
              <Card>
                <CardContent className="space-y-4 pt-6">
                  <p className="text-sm text-muted-foreground">
                    No stamps yet. Open a recipe, tap Start cooking, and finish the steps to earn
                    your first stamp.
                  </p>
                  <Button asChild variant="outline">
                    <Link to="/recipes">Browse recipes</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <ul className="space-y-3">
                {stamps.map((s) => {
                  const name = s.dishes?.name || "Dish";
                  const slug = s.dishes?.slug;
                  const country = s.dishes?.country;
                  const when = s.earned_at
                    ? new Date(s.earned_at).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : null;
                  return (
                    <li key={s.id}>
                      <Card>
                        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                          <div>
                            {slug ? (
                              <Link
                                to={`/recipe/${slug}`}
                                className="font-medium text-foreground hover:text-primary"
                              >
                                {name}
                              </Link>
                            ) : (
                              <span className="font-medium">{name}</span>
                            )}
                            <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                              {country && <span>{country}</span>}
                              {when && <span>· {when}</span>}
                            </div>
                          </div>
                          <Stamp className="h-5 w-5 text-primary" aria-hidden />
                        </CardContent>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Passport;
