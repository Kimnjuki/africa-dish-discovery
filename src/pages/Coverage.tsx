import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  coverageJsonPayload,
  fetchCountryCoverage,
  type CountryCoverageSnapshot,
} from "@/lib/countryCoverage";
import { Download, ShieldCheck, MapPin, Sparkles, ChefHat, ArrowRight } from "lucide-react";
import { COMPETITIVE_SUMMARY, closestCompetitors, ladhaquestPlatform } from "@/lib/competitiveMatrix";

type SortMode = "count" | "name" | "region";

const Coverage = () => {
  const [snapshot, setSnapshot] = useState<CountryCoverageSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>("count");
  const [query, setQuery] = useState("");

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

  const filtered = useMemo(() => {
    if (!snapshot) return [];
    const q = query.trim().toLowerCase();
    let rows = snapshot.rows;
    if (q) {
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.slug.includes(q) ||
          r.subregion.toLowerCase().includes(q) ||
          r.iso2.toLowerCase() === q
      );
    }
    if (sortMode === "name") {
      return [...rows].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === "region") {
      return [...rows].sort(
        (a, b) =>
          a.subregion.localeCompare(b.subregion) || b.count - a.count || a.name.localeCompare(b.name)
      );
    }
    return rows;
  }, [snapshot, query, sortMode]);

  const byRegion = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const row of filtered) {
      const list = map.get(row.subregion) || [];
      list.push(row);
      map.set(row.subregion, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const thinCountries = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.rows]
      .filter((r) => r.count < 12)
      .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name));
  }, [snapshot]);

  const downloadJson = () => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(coverageJsonPayload(snapshot), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ladhaquest-coverage-${snapshot.generatedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const jsonLd = snapshot
    ? {
        "@context": "https://schema.org",
        "@type": "Dataset",
        name: "LadhaQuest African Recipe Coverage Ledger",
        description:
          "Public, auditable recipe counts for all 54 African countries on LadhaQuest.",
        url: "https://www.ladhaquest.com/coverage",
        dateModified: snapshot.generatedAt,
        creator: {
          "@type": "Organization",
          name: "LadhaQuest",
          url: "https://www.ladhaquest.com",
        },
        variableMeasured: [
          {
            "@type": "PropertyValue",
            name: "Published African recipes",
            value: snapshot.totalRecipes,
          },
          {
            "@type": "PropertyValue",
            name: "African countries with recipes",
            value: snapshot.countriesWithRecipes,
          },
        ],
      }
    : null;

  return (
    <div className="min-h-screen">
      <PageMeta
        title="Recipe Coverage Ledger — All 54 African Countries | LadhaQuest"
        description="Public, auditable count of published African recipes per country. Verify LadhaQuest’s 54-country catalog claim with live dish counts you can download."
        canonical="https://www.ladhaquest.com/coverage"
        keywords="african recipes by country, recipe coverage, 54 african countries, ladhaquest catalog"
      />
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <Navigation />
      <main className="container mx-auto px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Countries", href: "/countries" },
            { label: "Coverage ledger" },
          ]}
        />

        <header className="mb-8 max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Public &amp; auditable
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl md:text-5xl">
            African recipe coverage ledger
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Catalog size claims are easy to advertise and hard to verify. This ledger counts
            every published, indexable African recipe by country — the same filters that power
            search and country pages — so the 54-country claim is checkable, not just a headline.
            Personal offline exports are device caches, not this catalog census.
          </p>
        </header>

        {loading || !snapshot ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <Card className="mb-8 border-primary/15 bg-gradient-to-br from-primary/5 via-background to-secondary/5">
              <CardContent className="grid gap-6 p-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Published recipes
                  </p>
                  <p className="mt-1 text-3xl font-bold text-primary">
                    {snapshot.totalRecipes.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Countries covered
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {snapshot.countriesWithRecipes}/{snapshot.africanCountryTarget}
                  </p>
                  <Progress value={snapshot.coveragePercent} className="mt-2 h-2" />
                </div>
                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      Snapshot generated
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {new Date(snapshot.generatedAt).toLocaleString()}
                    </p>
                  </div>
                  <Button onClick={downloadJson} variant="outline" className="w-full sm:w-auto">
                    <Download className="mr-2 h-4 w-4" />
                    Download JSON
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by country or region…"
                className="max-w-sm"
                aria-label="Filter countries"
              />
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["count", "By recipe count"],
                    ["region", "By region"],
                    ["name", "A–Z"],
                  ] as const
                ).map(([mode, label]) => (
                  <Button
                    key={mode}
                    size="sm"
                    variant={sortMode === mode ? "default" : "outline"}
                    onClick={() => setSortMode(mode)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>

            {sortMode === "region" ? (
              byRegion.map(([region, list]) => (
                <section key={region} className="mb-8">
                  <h2 className="mb-3 text-xl font-semibold">{region}</h2>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((row) => (
                      <CountryCoverageCard key={row.slug} row={row} />
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((row) => (
                  <CountryCoverageCard key={row.slug} row={row} />
                ))}
              </div>
            )}

            {thinCountries.length > 0 && (
              <section className="mt-12 mb-10 rounded-xl border border-border/60 bg-muted/20 p-6">
                <h2 className="mb-2 text-xl font-semibold">Depth still needed</h2>
                <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
                  All 54 countries have at least one published recipe. These hubs still have fewer
                  than 12 public dishes, so catalog work should add depth here before expanding
                  already-dense cuisines.
                </p>
                <div className="flex flex-wrap gap-2">
                  {thinCountries.map((row) => (
                    <Link key={row.slug} to={`/country/${row.slug}`}>
                      <Badge variant="outline" className="tabular-nums">
                        {row.flag} {row.name} · {row.count}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-12 mb-10 rounded-xl border border-primary/15 bg-gradient-to-br from-primary/5 via-background to-transparent p-6">
              <h2 className="mb-2 text-xl font-semibold">Why auditable counts matter</h2>
              <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
                {COMPETITIVE_SUMMARY.key_insight} Recipe totals are easy to advertise; this ledger
                is how LadhaQuest makes continental coverage checkable — the catalog half of our
                cooking-companion edge.
              </p>
              <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {ladhaquestPlatform() && (
                  <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-sm">
                    <p className="font-semibold text-primary">LadhaQuest</p>
                    <p className="tabular-nums text-muted-foreground">
                      {ladhaquestPlatform()!.catalog_size?.toLocaleString()}+ recipes ·{" "}
                      {ladhaquestPlatform()!.africa_countries} countries
                    </p>
                  </div>
                )}
                {closestCompetitors(3).map((c) => (
                  <div key={c.id} className="rounded-lg border border-border/60 px-3 py-2 text-sm">
                    <p className="font-semibold">{c.name}</p>
                    <p className="tabular-nums text-muted-foreground">
                      {c.catalog_size != null
                        ? `${c.catalog_size.toLocaleString()} ${c.catalog_unit}`
                        : c.catalog_unit}{" "}
                      · {c.africa_countries} countries
                    </p>
                  </div>
                ))}
              </div>
              <Link
                to="/cooking-companion"
                className="inline-flex items-center text-sm font-medium text-primary hover:underline"
              >
                See full competitive matrix
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </section>

            <section className="rounded-xl border border-border/60 bg-muted/30 p-6">
              <h2 className="mb-3 text-xl font-semibold">How counts are calculated</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  Only recipes marked published and indexable are counted — the same gate used on
                  public browse pages.
                </li>
                <li>
                  Country attribution uses canonical country slugs so aliases (e.g. Cape Verde /
                  Cabo Verde) do not double-count.
                </li>
                <li>
                  The ledger lists all {snapshot.africanCountryTarget} African UN member states,
                  including any with zero recipes, so gaps stay visible.
                </li>
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild variant="hero">
                  <Link to="/countries">
                    <MapPin className="mr-2 h-4 w-4" />
                    Browse country guides
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/pantry">
                    <ChefHat className="mr-2 h-4 w-4" />
                    Cook from your pantry
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/meal-planner">
                    <Sparkles className="mr-2 h-4 w-4" />
                    AI meal planner
                  </Link>
                </Button>
              </div>
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

function CountryCoverageCard({
  row,
}: {
  row: CountryCoverageSnapshot["rows"][number];
}) {
  return (
    <Link to={`/country/${row.slug}`}>
      <Card className="h-full transition-all hover:border-primary/40 hover:shadow-md">
        <CardContent className="flex items-center gap-3 p-4">
          <span className="text-3xl" aria-hidden>
            {row.flag}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{row.name}</p>
            <p className="text-xs text-muted-foreground">{row.subregion}</p>
          </div>
          <Badge variant={row.count > 0 ? "secondary" : "outline"} className="shrink-0 tabular-nums">
            {row.count} {row.count === 1 ? "recipe" : "recipes"}
          </Badge>
        </CardContent>
      </Card>
    </Link>
  );
}

export default Coverage;
