import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { COMPARISON_GUIDES } from "@/lib/comparisonGuides";

const GuidesIndex = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="African Cooking Guides | LadhaQuest"
        description="Side-by-side African cooking guides comparing ugali vs fufu, jollof styles, injera cousins, and grill classics such as nyama choma vs suya."
        canonical="https://www.ladhaquest.com/guides"
      />
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Guides" }]} />
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">African cooking guides</h1>
        <p className="mb-8 text-muted-foreground">
          Side-by-side guides for African staples, rice dishes, and grill classics.
        </p>
        <ul className="space-y-3">
          {COMPARISON_GUIDES.map((guide) => (
            <li key={guide.path}>
              <Link
                to={guide.path}
                className="block rounded-lg border p-4 hover:border-primary/50"
              >
                <span className="font-semibold text-primary">{guide.h1}</span>
                <p className="mt-1 text-sm text-muted-foreground">{guide.description}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted-foreground">
          <Link to="/african-staple-foods" className="text-primary hover:underline">
            African staple foods
          </Link>
          {" · "}
          <Link to="/recipe-index" className="text-primary hover:underline">
            Recipe index
          </Link>
          {" · "}
          <Link to="/countries" className="text-primary hover:underline">
            Country guides
          </Link>
        </p>
      </main>
      <Footer />
    </div>
  );
};

export default GuidesIndex;
