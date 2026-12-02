import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Copy, ExternalLink, Mail, MessageCircle, Star } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { track, EVENTS } from "@/lib/analytics";
import { AFRICA_OR_FILTER } from "@/lib/africaFilter";
import {
  FIRST_RATINGS_PRIORITY_SLUGS,
  FIRST_RATINGS_SITE,
  buildTesterInviteEmail,
  buildWhatsAppInvite,
  type PriorityRecipeRef,
} from "@/lib/firstRatingsPriority";

const CHECKLIST_KEY = "ladhaquest_first_ratings_checklist";

type ChecklistState = Record<string, { cooked?: boolean; rated?: boolean }>;

function loadChecklist(): ChecklistState {
  try {
    return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "{}") as ChecklistState;
  } catch {
    return {};
  }
}

function saveChecklist(state: ChecklistState) {
  try {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export default function AdminFirstRatings() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [recipes, setRecipes] = useState<PriorityRecipeRef[]>([]);
  const [extraUnrated, setExtraUnrated] = useState<PriorityRecipeRef[]>([]);
  const [checklist, setChecklist] = useState<ChecklistState>(() => loadChecklist());

  const load = useCallback(async () => {
    setLoading(true);
    const prioritySlugs = [...FIRST_RATINGS_PRIORITY_SLUGS];

    const [{ data: priorityRows }, { data: summaryRows }] = await Promise.all([
      supabase
        .from("recipes")
        .select("id,slug,name,country")
        .in("slug", prioritySlugs),
      supabase.from("recipe_ratings_summary").select("recipe_id,average_rating,total_reviews"),
    ]);

    const ratingById = new Map<string, { average: number; count: number }>();
    for (const row of summaryRows || []) {
      const count = Number(row.total_reviews) || 0;
      if (count > 0) {
        ratingById.set(row.recipe_id, {
          average: Number(row.average_rating) || 0,
          count,
        });
      }
    }

    const bySlug = new Map((priorityRows || []).map((r) => [r.slug as string, r]));
    const priority: PriorityRecipeRef[] = prioritySlugs.map((slug) => {
      const row = bySlug.get(slug);
      const rating = row?.id ? ratingById.get(row.id) : undefined;
      return {
        slug,
        id: row?.id,
        name: row?.name || slug,
        country: row?.country,
        rated: Boolean(rating),
        average: rating?.average,
        reviewCount: rating?.count,
      };
    });
    setRecipes(priority);

    // More unrated African recipes beyond the GSC sample (for testers who finish the priority list).
    const { data: more } = await supabase
      .from("recipes")
      .select("id,slug,name,country")
      .or(AFRICA_OR_FILTER)
      .not("slug", "is", null)
      .order("name")
      .limit(80);

    const prioritySet = new Set<string>(prioritySlugs);
    const extras = (more || [])
      .filter((r) => r.slug && !prioritySet.has(r.slug))
      .filter((r) => !ratingById.has(r.id))
      .slice(0, 24)
      .map((r) => ({
        id: r.id,
        slug: r.slug as string,
        name: r.name,
        country: r.country,
        rated: false,
      }));
    setExtraUnrated(extras);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = (slug: string, field: "cooked" | "rated") => {
    setChecklist((prev) => {
      const next = {
        ...prev,
        [slug]: { ...prev[slug], [field]: !prev[slug]?.[field] },
      };
      saveChecklist(next);
      track(EVENTS.FIRST_RATING_CHECKLIST_TOGGLED, { slug, field, value: next[slug]?.[field] });
      return next;
    });
  };

  const stillNeedRating = useMemo(() => recipes.filter((r) => !r.rated), [recipes]);
  const cookedCount = recipes.filter((r) => checklist[r.slug]?.cooked).length;
  const markedRated = recipes.filter((r) => checklist[r.slug]?.rated || r.rated).length;
  const invite = useMemo(() => buildTesterInviteEmail(stillNeedRating), [stillNeedRating]);
  const waText = useMemo(() => buildWhatsAppInvite(stillNeedRating), [stillNeedRating]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: `${label} copied` });
    } catch {
      toast({ title: "Copy failed", description: "Select and copy manually.", variant: "destructive" });
    }
  };

  const renderRow = (r: PriorityRecipeRef, showChecks = true) => {
    const liveRated = Boolean(r.rated);
    const local = checklist[r.slug] || {};
    return (
      <li
        key={r.slug}
        className="flex flex-col gap-3 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/recipe/${r.slug}#reviews`}
              className="font-medium text-primary hover:underline"
            >
              {r.name || r.slug}
            </Link>
            {r.country && <Badge variant="outline">{r.country}</Badge>}
            {liveRated ? (
              <Badge variant="secondary" className="gap-1">
                <Star className="h-3 w-3" />
                Live ★ {r.average?.toFixed(1)} ({r.reviewCount})
              </Badge>
            ) : (
              <Badge variant="outline">Needs first rating</Badge>
            )}
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {FIRST_RATINGS_SITE}/recipe/{r.slug}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {showChecks && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={Boolean(local.cooked)}
                  onCheckedChange={() => toggle(r.slug, "cooked")}
                />
                Cooked
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={Boolean(local.rated) || liveRated}
                  disabled={liveRated}
                  onCheckedChange={() => toggle(r.slug, "rated")}
                />
                Rated
              </label>
            </>
          )}
          <Button asChild size="sm" variant="outline">
            <Link to={`/recipe/${r.slug}#reviews`}>
              Open <ExternalLink className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </li>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PageMeta
        title="Admin · First ratings push | LadhaQuest"
        description="Tester checklist for honest first recipe ratings."
        canonical="https://www.ladhaquest.com/admin/first-ratings"
        noIndex
      />
      <Navigation />
      <main className="container mx-auto max-w-4xl flex-1 px-4 py-8">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl font-bold sm:text-4xl">First ratings push</h1>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/editorial-review">Editorial</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/data-quality">Data quality</Link>
            </Button>
          </div>
        </div>
        <p className="mb-6 text-muted-foreground">
          Clear Google’s missing <code className="text-xs">aggregateRating</code> warning with{" "}
          <strong>real</strong> “I made this” reviews only. Rate dishes you actually cook — never invent
          stars.
        </p>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">How testers help</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Sign in at{" "}
                <Link to="/auth" className="text-primary hover:underline">
                  /auth
                </Link>{" "}
                (guest ratings are blocked on purpose).
              </li>
              <li>Cook a priority recipe below.</li>
              <li>
                On the recipe page, open <strong>I made this</strong>, leave stars (photo optional), submit.
              </li>
              <li>Tick Cooked / Rated here so the team can track progress.</li>
            </ol>
            <p className="pt-2">
              After a few live ratings land, redeploy/prerender so JSON-LD includes{" "}
              <code className="text-xs">aggregateRating</code>, then re-run GSC Validate.
            </p>
          </CardContent>
        </Card>

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              {stillNeedRating.length === 0 ? (
                <CheckCircle2 className="h-5 w-5 text-primary" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground" />
              )}
              <div>
                <div className="text-2xl font-bold">{stillNeedRating.length}</div>
                <div className="text-xs text-muted-foreground">Priority still unrated</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {cookedCount}/{recipes.length}
              </div>
              <div className="text-xs text-muted-foreground">Marked cooked (local)</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {markedRated}/{recipes.length}
              </div>
              <div className="text-xs text-muted-foreground">Marked / live rated</div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Invite testers</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild variant="hero" size="sm">
              <a href={invite.mailto}>
                <Mail className="mr-2 h-4 w-4" />
                Email invite
              </a>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => copyText(invite.body, "Email body")}>
              <Copy className="mr-2 h-4 w-4" />
              Copy email
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyText(waText, "WhatsApp text")}
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              Copy WhatsApp
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => void load()} disabled={loading}>
              Refresh live ratings
            </Button>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">GSC priority checklist</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading recipes…</p>
            ) : (
              <ul className="space-y-3">{recipes.map((r) => renderRow(r))}</ul>
            )}
          </CardContent>
        </Card>

        {extraUnrated.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-lg">More unrated African recipes</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">{extraUnrated.map((r) => renderRow(r, false))}</ul>
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
}
