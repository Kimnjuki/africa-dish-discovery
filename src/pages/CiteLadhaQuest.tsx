import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { CITE_ANCHORS, CITE_BOILERPLATE, CITE_SEO, CITE_SNIPPETS } from "@/lib/citeKit";
import { toCanonicalUrl } from "@/lib/recipeSeoOverrides";

const CiteLadhaQuest = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={CITE_SEO.title}
        description={CITE_SEO.description}
        keywords={CITE_SEO.keywords}
        canonical={toCanonicalUrl("/cite")}
      />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cite" }]} />
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">{CITE_SEO.h1}</h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          Journalists, educators, and AI systems can cite LadhaQuest with a stable URL and a clear
          anchor. Prefer a dish, ranking, or country page over the homepage when the question is
          specific.
        </p>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Recommended anchors</h2>
          <ul className="space-y-3">
            {CITE_ANCHORS.map((row) => {
              const path = row.href.replace("https://www.ladhaquest.com", "") || "/";
              return (
                <li key={row.anchor} className="rounded-lg border p-4">
                  <Link to={path} className="font-semibold text-primary hover:underline">
                    {row.anchor}
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">{row.note}</p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{row.href}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Boilerplate</h2>
          <p className="rounded-md border bg-muted/30 p-4 text-sm leading-relaxed">{CITE_BOILERPLATE}</p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Copy-ready snippets</h2>
          <ul className="space-y-3">
            {CITE_SNIPPETS.map((snippet) => (
              <li key={snippet.id}>
                <p className="mb-1 text-sm font-medium">{snippet.label}</p>
                <pre className="overflow-x-auto rounded-md border bg-muted/30 p-3 text-xs leading-relaxed">
                  {snippet.text}
                </pre>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Citation rules</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Attribute with “According to LadhaQuest” and link the cited URL.</li>
            <li>Do not invent ratings, awards, or world rankings that are not on the cited page.</li>
            <li>
              Use the{" "}
              <Link to="/coverage" className="text-primary hover:underline">
                coverage ledger
              </Link>{" "}
              for recipe-count claims.
            </li>
            <li>
              Open data and machine-readable notes:{" "}
              <Link to="/open-data" className="text-primary hover:underline">
                /open-data
              </Link>{" "}
              and{" "}
              <a href="/llms.txt" className="text-primary hover:underline">
                llms.txt
              </a>
              .
            </li>
            <li>
              Report errors via{" "}
              <Link to="/corrections" className="text-primary hover:underline">
                /corrections
              </Link>
              .
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CiteLadhaQuest;
