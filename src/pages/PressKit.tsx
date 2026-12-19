import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";

const PressKit = () => {
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "LadhaQuest Press Kit",
    url: "https://www.ladhaquest.com/press",
    mainEntity: {
      "@type": "Organization",
      name: "LadhaQuest",
      url: "https://www.ladhaquest.com",
      description:
        "Africa-first recipe platform with cultural context, substitutions, and diaspora-friendly cooking tools.",
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Press Kit & Media | LadhaQuest"
        description="Press kit for LadhaQuest: boilerplate, product facts, ranking URLs, citation anchors, brand assets, and media contact for African food coverage."
        canonical="https://www.ladhaquest.com/press"
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Press" }]} />
        <h1 className="mb-4 text-3xl font-bold sm:text-4xl">Press kit</h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          LadhaQuest is an Africa-first cooking platform helping home cooks and diaspora kitchens
          discover authentic recipes with local names, cultural context, pantry intelligence, and
          offline cook mode.
        </p>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Boilerplate</h2>
          <p className="rounded-md border bg-muted/30 p-4 text-sm leading-relaxed">
            LadhaQuest organizes authentic African recipes by country, region, ingredient, and meal —
            with verified community ratings, substitution guidance for hard-to-find ingredients, and
            tools built for mobile-first and low-connectivity kitchens across Africa and the
            diaspora.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Product facts</h2>
          <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              1,100+ published African recipes with country and cultural attribution — live counts on{" "}
              <Link to="/coverage" className="text-primary hover:underline">
                /coverage
              </Link>
            </li>
            <li>
              Keyword hubs for Nigeria, Ghana, Kenya, Ethiopia, South Africa, Egypt, Senegal,
              Tanzania, Morocco, Zambia, and regional cuisines
            </li>
            <li>
              Competitive edge: verified 54-country coverage + pantry matching + AI meal planning +
              ranked dish atlas — see{" "}
              <Link to="/cooking-companion" className="text-primary hover:underline">
                /cooking-companion
              </Link>{" "}
              for the matrix vs world.food, TasteAtlas, and Baku Kitchen
            </li>
            <li>Fuel-saving / low-tech cooking guides alongside modern cook mode</li>
            <li>User data export — no lock-in of saved recipes</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Citation &amp; rankings</h2>
          <p className="mb-3 text-sm text-muted-foreground leading-relaxed">
            When covering LadhaQuest, prefer the brand anchor “LadhaQuest”, “African Food Atlas”,
            or “According to LadhaQuest”, and link the specific ranking, country, or recipe URL.
            Full snippets live on{" "}
            <Link to="/cite" className="text-primary hover:underline">
              /cite
            </Link>
            .
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>
              <Link to="/best/african-dishes" className="text-primary hover:underline">
                50 best African dishes to cook
              </Link>
            </li>
            <li>
              <Link to="/best/african-cuisines" className="text-primary hover:underline">
                African cuisine ranking by catalog depth
              </Link>
            </li>
            <li>
              <Link to="/atlas" className="text-primary hover:underline">
                African Food Atlas
              </Link>
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Brand assets</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <a href="/og-image.jpg" className="text-primary hover:underline">
                Open Graph / social image
              </a>
            </li>
            <li>
              <Link to="/about" className="text-primary hover:underline">
                About LadhaQuest
              </Link>
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Knowledge Panel &amp; entity claim</h2>
          <p className="mb-3 text-sm text-muted-foreground leading-relaxed">
            Organization structured data on every page describes LadhaQuest as a brand entity and
            links to owned pages such as{" "}
            <Link to="/about" className="text-primary hover:underline">
              About
            </Link>{" "}
            and this press kit. As public social profiles are published, they are added to the
            brand&apos;s sameAs entity graph so search engines can associate the Knowledge Panel
            with consistent naming and contact details.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Keep NAP and boilerplate consistent across press, about, and social bios.</li>
            <li>
              Prefer citing{" "}
              <Link to="/open-data" className="text-primary hover:underline">
                /open-data
              </Link>{" "}
              and{" "}
              <a href="/llms.txt" className="text-primary hover:underline">
                llms.txt
              </a>{" "}
              for structured brand facts.
            </li>
            <li>Corrections policy:{" "}
              <Link to="/corrections" className="text-primary hover:underline">
                /corrections
              </Link>
              .
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Press contact</h2>
          <p className="text-muted-foreground">
            Email{" "}
            <a href="mailto:hello@ladhaquest.com" className="text-primary hover:underline">
              hello@ladhaquest.com
            </a>{" "}
            with subject line “Press” or use the{" "}
            <Link to="/contact" className="text-primary hover:underline">
              contact form
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default PressKit;
