import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { HubSeoContent } from "@/components/seo/HubSeoContent";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  fetchCountryCoverage,
  type CountryCoverageSnapshot,
} from "@/lib/countryCoverage";
import { ShieldCheck, Download } from "lucide-react";

const CountriesIndex = () => {
  const [snapshot, setSnapshot] = useState<CountryCoverageSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchCountryCoverage();
        if (!cancelled) setSnapshot(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(() => {
    if (!snapshot) return [] as [string, CountryCoverageSnapshot["rows"]][];
    const map = new Map<string, CountryCoverageSnapshot["rows"]>();
    for (const row of snapshot.rows) {
      const list = map.get(row.subregion) || [];
      list.push(row);
      map.set(row.subregion, list);
    }
    return [...map.entries()]
      .map(([region, list]) => [
        region,
        [...list].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      ] as [string, CountryCoverageSnapshot["rows"]])
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [snapshot]);

  return (
    <div className="min-h-screen">
      <PageMeta
        title="African Recipes by Country & Island | LadhaQuest"
        description="Browse authentic African recipes by country — all 54 nations with live dish counts, pantry staples, and step-by-step cooking guides."
        canonical="https://www.ladhaquest.com/countries"
      />
      <Navigation />
      <main className="container mx-auto px-6 py-12 pt-24">
        <header className="mb-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold">African Recipes by Country</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            {snapshot
              ? `${snapshot.totalRecipes.toLocaleString()} published recipes across ${snapshot.countriesWithRecipes} of ${snapshot.africanCountryTarget} African countries — counts you can audit.`
              : "Explore African cuisines across the mainland and islands"}
          </p>
        </header>

        <Card className="mb-8 max-w-2xl mx-auto border-primary/15">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Verified country coverage
              </span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {snapshot
                  ? `${snapshot.countriesWithRecipes}/${snapshot.africanCountryTarget}`
                  : "—/54"}
              </span>
            </div>
            <Progress value={snapshot?.coveragePercent ?? 0} className="h-3" />
            <p className="text-xs text-muted-foreground mt-2">
              Every country below shows a live recipe count. Gaps stay visible — download the full
              ledger anytime.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to="/coverage">
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Open coverage ledger
                </Link>
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link to="/atlas">Top dishes atlas</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading || !snapshot ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[...Array(12)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : (
          grouped.map(([region, list]) => (
            <section key={region} className="mb-10">
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-2xl font-semibold">{region}</h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {list.reduce((s, c) => s + c.count, 0).toLocaleString()} recipes · {list.length}{" "}
                  countries
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {list.map((c) => (
                  <Link key={c.slug} to={`/country/${c.slug}`}>
                    <Card className="h-full hover:shadow-md hover:border-primary/50 transition-all">
                      <CardContent className="p-4 flex items-center gap-3">
                        <span className="text-3xl">{c.flag}</span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold truncate">{c.name}</p>
                          <Badge
                            variant={c.count > 0 ? "secondary" : "outline"}
                            className="mt-1 text-[10px] tabular-nums"
                          >
                            {c.count} {c.count === 1 ? "dish" : "dishes"}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
        <RelatedLinks path="/countries" className="my-10" />
        <HubSeoContent path="/countries" hideHeading />
      </main>
      <Footer />
    </div>
  );
};

export default CountriesIndex;
