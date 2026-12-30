import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ExternalLink } from "lucide-react";
import { BLOCKER_LABELS } from "@/lib/recipe-lifecycle";

type ReadinessRow = {
  id: string;
  slug: string;
  name: string;
  status: string;
  noindex: boolean | null;
  content_rights_status: string | null;
  country: string | null;
  is_african: boolean | null;
  blockers: string[] | null;
};

function blockerHref(blocker: string, slug: string): string {
  switch (blocker) {
    case "rights_unconfirmed":
      return "/editorial-review";
    case "ingredients_not_normalised":
      return "/admin/data-quality";
    case "missing_country":
    case "non_african_pending_d1":
      return `/recipe/${slug}`;
    case "missing_times":
    case "missing_servings":
    case "missing_summary":
    case "missing_image":
    case "missing_steps":
      return `/recipe-uploader`;
    default:
      return `/recipe/${slug}`;
  }
}

export default function AdminPublishReadiness() {
  const { toast } = useToast();
  const [rows, setRows] = useState<ReadinessRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("recipe_publish_readiness")
      .select(
        "id,slug,name,status,noindex,content_rights_status,country,is_african,blockers"
      )
      .eq("status", "draft")
      .limit(500);

    if (error) {
      toast({
        title: "Failed to load publish readiness",
        description: error.message,
        variant: "destructive",
      });
      setRows([]);
    } else {
      const sorted = ((data || []) as ReadinessRow[]).sort((a, b) => {
        const al = a.blockers?.length ?? 0;
        const bl = b.blockers?.length ?? 0;
        if (al !== bl) return al - bl;
        return (a.name || "").localeCompare(b.name || "");
      });
      setRows(sorted);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const blockerKeys = useMemo(() => {
    const keys = new Set<string>();
    rows.forEach((r) => (r.blockers || []).forEach((b) => keys.add(b)));
    return Array.from(keys).sort();
  }, [rows]);

  const visible = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((r) => (r.blockers || []).includes(filter));
  }, [rows, filter]);

  return (
    <div className="min-h-screen flex flex-col">
      <PageMeta title="Publish readiness | Admin" description="Review recipe publication readiness." noIndex />
      <Navigation />
      <main className="container mx-auto max-w-5xl flex-1 px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl tracking-tight">Publish readiness</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Draft recipes sorted by fewest blockers. Publish trigger stays off until T26.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
          </Button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
          >
            All ({rows.length})
          </Button>
          {blockerKeys.map((key) => {
            const n = rows.filter((r) => (r.blockers || []).includes(key)).length;
            return (
              <Button
                key={key}
                size="sm"
                variant={filter === key ? "default" : "outline"}
                onClick={() => setFilter(key)}
              >
                {BLOCKER_LABELS[key] || key} ({n})
              </Button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ul className="divide-y rounded-md border">
            {visible.map((row) => (
              <li key={row.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/recipe/${row.slug}`}
                      className="truncate font-medium hover:underline"
                    >
                      {row.name}
                    </Link>
                    <Badge variant="secondary">{row.status}</Badge>
                    {row.noindex ? <Badge variant="outline">noindex</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {row.country || "—"} · {row.slug}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(row.blockers || []).length === 0 ? (
                    <Badge>Ready</Badge>
                  ) : (
                    (row.blockers || []).map((b) => (
                      <Link key={b} to={blockerHref(b, row.slug)}>
                        <Badge variant="destructive" className="gap-1">
                          {BLOCKER_LABELS[b] || b}
                          <ExternalLink className="h-3 w-3" />
                        </Badge>
                      </Link>
                    ))
                  )}
                </div>
              </li>
            ))}
            {visible.length === 0 ? (
              <li className="px-4 py-10 text-center text-sm text-muted-foreground">
                No draft recipes match this filter.
              </li>
            ) : null}
          </ul>
        )}

        <nav
          className="mt-10 flex flex-wrap gap-x-4 gap-y-2 border-t pt-6 text-sm text-muted-foreground"
          aria-label="Admin tools"
        >
          <Link to="/admin/imports" className="hover:text-foreground hover:underline">
            Imports
          </Link>
          <Link to="/admin/dish-dedup" className="hover:text-foreground hover:underline">
            Dish dedup
          </Link>
          <Link to="/admin/external-images" className="hover:text-foreground hover:underline">
            External images
          </Link>
          <Link to="/admin/data-quality" className="hover:text-foreground hover:underline">
            Data quality
          </Link>
        </nav>
      </main>
      <Footer />
    </div>
  );
}
