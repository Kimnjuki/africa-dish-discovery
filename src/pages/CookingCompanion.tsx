import { Link } from "react-router-dom";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from "recharts";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  COMPETITIVE_MATRIX,
  COMPETITIVE_SUMMARY,
  COOKING_COMPANION_PILLARS,
  closestCompetitors,
  ladhaquestPlatform,
  matrixChartPoints,
} from "@/lib/competitiveMatrix";
import {
  ArrowRight,
  Refrigerator,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

const pillarIcons = {
  coverage: ShieldCheck,
  pantry: Refrigerator,
  ai: Sparkles,
} as const;

const CookingCompanion = () => {
  const points = matrixChartPoints();
  const subject = ladhaquestPlatform();
  const rivals = closestCompetitors(5);
  const insight = COMPETITIVE_SUMMARY.key_insight;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "LadhaQuest Cooking Companion Advantage",
    description:
      "How LadhaQuest defends its pan-African position: verified 54-country coverage, pantry-aware cooking, and AI meal planning.",
    url: "https://www.ladhaquest.com/cooking-companion",
    about: {
      "@type": "Organization",
      name: "LadhaQuest",
      url: "https://www.ladhaquest.com",
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Cooking Companion Advantage | LadhaQuest vs African Recipe Platforms"
        description="LadhaQuest’s edge is not just catalog size. See how verified 54-country coverage, pantry matching, and AI meal planning stack up against world.food, TasteAtlas, and Baku Kitchen."
        canonical="https://www.ladhaquest.com/cooking-companion"
        keywords="african recipe platform, ladhaquest vs tasteatlas, pan-african cooking companion, african recipe coverage"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navigation />
      <main className="container mx-auto px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Cooking companion" },
          ]}
        />

        <header className="mx-auto mb-10 max-w-3xl text-center">
          <p className="mb-2 text-sm font-semibold tracking-wide text-primary">
            Biggest competitive advantage
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            The pan-African cooking companion
          </h1>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            Catalog size is easy to advertise and hard to defend. LadhaQuest wins as the most
            complete African cooking companion — combining what world.food, Baku Kitchen, The
            Africa Blog, and TasteAtlas do not combine well: verified country depth, pantry-aware
            cooking, and AI meal planning.
          </p>
        </header>

        {/* Three pillars */}
        <section className="mb-14 grid gap-4 sm:grid-cols-3">
          {COOKING_COMPANION_PILLARS.map((pillar) => {
            const Icon = pillarIcons[pillar.id as keyof typeof pillarIcons];
            return (
              <article
                key={pillar.id}
                className="flex flex-col rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 via-background to-transparent p-5"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="h-5 w-5 text-primary" aria-hidden />
                </div>
                <h2 className="mb-2 font-semibold">{pillar.title}</h2>
                <p className="mb-4 flex-1 text-sm text-muted-foreground leading-relaxed">
                  {pillar.body}
                </p>
                <Link
                  to={pillar.href}
                  className="inline-flex items-center text-sm font-medium text-primary hover:underline"
                >
                  {pillar.cta}
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </article>
            );
          })}
        </section>

        {/* Competitive matrix chart */}
        <section className="mb-14">
          <div className="mb-6 max-w-2xl">
            <h2 className="text-2xl font-bold">Competitive matrix</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Cuisine depth (catalog breadth + country coverage) vs market footprint (brand and
              geographic reach). Bubble size ≈ published catalog size.{" "}
              <span className="text-foreground">{insight}</span>
            </p>
          </div>

          <Card className="overflow-hidden border-border/60">
            <CardContent className="p-4 sm:p-6">
              <div className="h-[340px] w-full sm:h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 12, right: 12, bottom: 28, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                    <XAxis
                      type="number"
                      dataKey="x"
                      name="Cuisine depth"
                      domain={[4, 11]}
                      tickCount={8}
                      label={{
                        value: "Cuisine depth →",
                        position: "insideBottom",
                        offset: -16,
                        style: { fill: "hsl(var(--muted-foreground))", fontSize: 12 },
                      }}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      name="Market footprint"
                      domain={[3, 11]}
                      tickCount={8}
                      label={{
                        value: "Market footprint →",
                        angle: -90,
                        position: "insideLeft",
                        style: { fill: "hsl(var(--muted-foreground))", fontSize: 12 },
                      }}
                    />
                    <ZAxis type="number" dataKey="z" range={[80, 420]} />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.[0]) return null;
                        const d = payload[0].payload as (typeof points)[number];
                        return (
                          <div className="rounded-lg border bg-background px-3 py-2 text-sm shadow-md">
                            <p className="font-semibold">{d.name}</p>
                            <p className="text-muted-foreground">{d.catalogLabel}</p>
                            <p className="text-xs text-muted-foreground">
                              Depth {d.x} · Footprint {d.y}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine x={10} stroke="hsl(var(--primary))" strokeOpacity={0.25} />
                    <Scatter data={points} name="Platforms">
                      {points.map((p) => (
                        <Cell
                          key={p.id}
                          fill={
                            p.isSubject
                              ? "hsl(var(--primary))"
                              : p.id === "tasteatlas"
                                ? "hsl(24 70% 45%)"
                                : "hsl(var(--muted-foreground))"
                          }
                          fillOpacity={p.isSubject ? 1 : 0.65}
                          stroke={p.isSubject ? "hsl(var(--primary))" : "transparent"}
                          strokeWidth={p.isSubject ? 2 : 0}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" /> LadhaQuest
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: "hsl(24 70% 45%)" }}
                  />{" "}
                  TasteAtlas (indirect)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/70" /> Other
                  platforms
                </span>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Rival table */}
        <section className="mb-14">
          <h2 className="mb-4 text-2xl font-bold">Who pressures the position</h2>
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Platform</th>
                  <th className="px-4 py-3 font-medium">African coverage</th>
                  <th className="px-4 py-3 font-medium">Catalog</th>
                  <th className="px-4 py-3 font-medium">Main threat</th>
                </tr>
              </thead>
              <tbody>
                {subject && (
                  <tr className="border-b bg-primary/5">
                    <td className="px-4 py-3 font-semibold">
                      {subject.name}{" "}
                      <Badge variant="secondary" className="ml-1">
                        You
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{subject.africa_coverage}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {subject.catalog_size?.toLocaleString()} {subject.catalog_unit}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      Catalog leader — defend with companion tools
                    </td>
                  </tr>
                )}
                {rivals.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="px-4 py-3">{r.africa_coverage}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {r.catalog_size != null
                        ? `${r.catalog_size.toLocaleString()} ${r.catalog_unit}`
                        : r.catalog_unit}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {r.id === "world_food" && "Closest breadth match (~7% behind)"}
                      {r.id === "tasteatlas" && "Brand + discovery traffic"}
                      {r.id === "baku_kitchen" && "Country-by-country atlas structure"}
                      {r.id === "the_africa_blog" && "SEO-led practical recipe pages"}
                      {r.id === "54_flavours" && "Mirrors “all 54 countries” positioning"}
                      {!["world_food", "tasteatlas", "baku_kitchen", "the_africa_blog", "54_flavours"].includes(
                        r.id
                      ) && r.threat_level}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Matrix generated {COMPETITIVE_MATRIX.meta.generated}. Download the dataset:{" "}
            <a
              href="/data/competitive-matrix.json"
              className="text-primary hover:underline"
              download
            >
              competitive-matrix.json
            </a>
          </p>
        </section>

        {/* Defense play */}
        <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-amber-50/80 via-background to-orange-50/40 p-6 dark:from-amber-950/20 dark:to-orange-950/10 sm:p-8">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold">How we defend the lead</h2>
          </div>
          <ul className="mb-6 space-y-2 text-sm text-muted-foreground leading-relaxed">
            <li>
              Publish live per-country counts so the 54-country catalog claim is auditable — not just
              a headline competitors can blur.
            </li>
            <li>
              Make pantry matching and AI planning visibly useful tonight, so scale becomes a
              cooking companion rather than a list.
            </li>
            <li>
              Rank dishes and answer “what should I eat in Ethiopia?” on the atlas — the discovery
              job TasteAtlas owns globally, done with African depth.
            </li>
          </ul>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="hero" size="lg">
              <Link to="/coverage">Verify the catalog</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/pantry">Cook from pantry</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/atlas">Browse dish atlas</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CookingCompanion;
