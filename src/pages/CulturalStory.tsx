import { useEffect, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import { PageMeta } from "@/components/seo/PageMeta";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

/**
 * Soft-404 fix: /story/* consolidates to /dish/* (nginx also 301s).
 * Keeps old story links working without serving thin duplicate 200 pages.
 */
const CulturalStory = () => {
  const { dishSlug } = useParams<{ dishSlug: string }>();
  const [resolvedSlug, setResolvedSlug] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!dishSlug) return;
    if (dishSlug.length < 3) {
      setMissing(true);
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("dishes")
        .select("slug")
        .eq("slug", dishSlug)
        .maybeSingle();
      if (data?.slug) {
        setResolvedSlug(data.slug);
      } else {
        // Still send users to /dish/{slug} so encyclopedia can resolve or 404.
        setResolvedSlug(dishSlug);
      }
      setLoading(false);
    })();
  }, [dishSlug]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <PageMeta
          title="Cultural story | LadhaQuest"
          description="Redirecting to the dish encyclopedia."
          noIndex
        />
        <Navigation />
        <div className="container mx-auto space-y-6 px-6 py-12">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (missing || !resolvedSlug) {
    return (
      <div className="min-h-screen">
        <PageMeta
          title="Story Not Found | LadhaQuest"
          description="That cultural story could not be found. Browse African dishes on LadhaQuest."
          canonical="https://www.ladhaquest.com/atlas"
          noIndex
        />
        <Navigation />
        <div className="container mx-auto px-6 py-24 text-center">
          <h1 className="mb-4 text-3xl font-bold">Story not found</h1>
          <Link to="/atlas">
            <Button>Back to the atlas</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <Navigate to={`/dish/${resolvedSlug}`} replace />;
};

export default CulturalStory;
