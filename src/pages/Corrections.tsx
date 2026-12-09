import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";

const Corrections = () => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Corrections & Cultural Accuracy",
    url: "https://www.ladhaquest.com/corrections",
    description:
      "How LadhaQuest handles naming, region, history, and recipe corrections for African dishes.",
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Corrections & Cultural Accuracy | LadhaQuest"
        description="Report naming, region, history, or method errors on LadhaQuest. We review corrections to keep African recipes culturally accurate."
        canonical="https://www.ladhaquest.com/corrections"
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Corrections" }]} />
        <h1 className="mb-4 text-3xl font-bold sm:text-4xl">Corrections &amp; cultural accuracy</h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          African food naming, regional variants, and history are living knowledge. If a page gets a
          local name, country attribution, technique, or story wrong, tell us — we treat corrections
          as part of the product, not an afterthought.
        </p>

        <section className="mb-8 space-y-3">
          <h2 className="text-xl font-semibold">What to report</h2>
          <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
            <li>Wrong or incomplete local / indigenous dish names</li>
            <li>Incorrect country, region, or community attribution</li>
            <li>Misleading history, occasion, or serving customs</li>
            <li>Unsafe method notes or missing allergen / safety context</li>
            <li>Broken or inauthentic hero photos for a dish</li>
          </ul>
        </section>

        <section className="mb-8 space-y-3">
          <h2 className="text-xl font-semibold">How to send a correction</h2>
          <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
            <li>
              Open the recipe or dish page and use <strong>Suggest a correction</strong> in the
              provenance section when available.
            </li>
            <li>
              Or use the{" "}
              <Link to="/contact?subject=Correction" className="text-primary hover:underline">
                contact form
              </Link>{" "}
              with the page URL and what should change.
            </li>
            <li>Include a source when you can (cookbook, elder, published article, or lived practice).</li>
          </ol>
        </section>

        <section className="mb-8 space-y-3">
          <h2 className="text-xl font-semibold">How we review</h2>
          <p className="text-muted-foreground leading-relaxed">
            Editorial review prioritises primary sources and community knowledge over viral blogs.
            Verification badges on recipe pages use plain language (for example Chef verified,
            Reviewed, Community documented). We do not invent star ratings — aggregate scores only
            appear after enough real &quot;I made this&quot; reviews.
          </p>
        </section>

        <section className="rounded-md border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">
            Prefer a direct link? Email via{" "}
            <Link to="/contact" className="text-primary hover:underline">
              Contact
            </Link>{" "}
            or read more about our approach on{" "}
            <Link to="/about" className="text-primary hover:underline">
              About
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Corrections;
