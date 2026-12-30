import { Link, useLocation } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { ArticleSchema } from "@/components/seo/ArticleSchema";
import { UpdatedDate } from "@/components/seo/ContentDates";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqSchema } from "@/components/seo/FaqSchema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getComparisonGuide } from "@/lib/comparisonGuides";
import { canonicalizeInternalHref } from "@/lib/publicInternalHref.mjs";
import NotFound from "@/pages/NotFound";

const ComparisonGuide = () => {
  const { pathname } = useLocation();
  const guide = getComparisonGuide(pathname);

  if (!guide) return <NotFound />;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={guide.title}
        description={guide.description}
        keywords={guide.keywords}
        canonical={`https://www.ladhaquest.com${guide.path}`}
      />
      <FaqSchema faqs={guide.faqs} idKey={guide.path} />
      <ArticleSchema path={guide.path} headline={guide.h1} description={guide.description} />
      <Navigation />
      <main className="pt-20 pb-16">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Guides", href: "/guides" },
              { label: guide.h1 },
            ]}
          />
          <header className="mb-8">
            <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">{guide.h1}</h1>
            <p className="mb-4 rounded-md border border-primary/20 bg-primary/5 p-4 text-base leading-relaxed sm:text-lg">
              {guide.directAnswer}
            </p>
            {guide.table && (
              <div className="mb-6 overflow-x-auto">
                <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                  <caption className="mb-2 text-left text-base font-medium text-foreground">
                    {guide.table.caption}
                  </caption>
                  <thead>
                    <tr className="border-b">
                      {guide.table.columns.map((column) => (
                        <th key={column || "label"} scope="col" className="px-3 py-2 font-semibold">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {guide.table.rows.map((row) => (
                      <tr key={row.join("|")} className="border-b border-border/70">
                        {row.map((cell, index) =>
                          index === 0 ? (
                            <th key={`${cell}-0`} scope="row" className="px-3 py-2 text-left align-top font-medium">
                              {cell}
                            </th>
                          ) : (
                            <td key={`${cell}-${index}`} className="px-3 py-2 align-top text-muted-foreground">
                              {cell}
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-muted-foreground leading-relaxed">{guide.intro}</p>
            <UpdatedDate path={guide.path} className="mt-3 text-sm text-muted-foreground" />
          </header>

          {guide.sections.map((section) => (
            <section key={section.heading} className="mb-8">
              <h2 className="mb-3 text-xl font-semibold sm:text-2xl">{section.heading}</h2>
              {section.paragraphs.map((p) => (
                <p key={p.slice(0, 48)} className="mb-3 text-muted-foreground leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}

          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Cook or explore next</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {guide.recipeLinks.map((l) => (
                  <li key={l.href}>
                    <Link to={canonicalizeInternalHref(l.href)} className="font-medium text-primary hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {guide.faqs.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>FAQ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {guide.faqs.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-medium">{f.q}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{f.a}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {guide.related.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Related comparisons</h2>
              <ul className="space-y-2">
                {guide.related.map((l) => (
                  <li key={l.href}>
                    <Link to={canonicalizeInternalHref(l.href)} className="text-primary hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ComparisonGuide;
