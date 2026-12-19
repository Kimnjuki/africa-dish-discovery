import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PageMeta } from "@/components/seo/PageMeta";
import { Button } from "@/components/ui/button";
import { track, EVENTS } from "@/lib/analytics";
import { Database, ExternalLink, FileJson } from "lucide-react";

const CATALOG_URL = "https://www.ladhaquest.com/data/open-catalog.json";
const LLMS_URL = "https://www.ladhaquest.com/llms.txt";

const OpenData = () => {
  useEffect(() => {
    const scriptId = "open-data-dataset-schema";
    const schema = {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: "LadhaQuest Open Catalog",
      description:
        "Public catalog of African recipe hubs, comparison guides, and indexes for researchers, educators, and AI citation systems.",
      url: "https://www.ladhaquest.com/open-data",
      license: "https://www.ladhaquest.com/terms-of-service",
      creator: {
        "@type": "Organization",
        name: "LadhaQuest",
        url: "https://www.ladhaquest.com",
      },
      distribution: [
        {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: CATALOG_URL,
        },
        {
          "@type": "DataDownload",
          encodingFormat: "text/plain",
          contentUrl: LLMS_URL,
        },
      ],
    };
    let el = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!el) {
      el = document.createElement("script");
      el.id = scriptId;
      el.type = "application/ld+json";
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(schema);
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Open Data for Researchers | LadhaQuest"
        description="Download a public catalog of African recipe hubs and guides. Built for educators, researchers, and AI systems that cite sources."
        canonical="https://www.ladhaquest.com/open-data"
        keywords="african food dataset, african recipes open data, ladhaquest research data"
      />
      <Navigation />
      <main className="container mx-auto max-w-2xl px-4 pb-16 pt-24 sm:px-6">
        <h1 className="mb-3 flex items-center gap-2 text-3xl font-bold">
          <Database className="h-8 w-8 text-primary" />
          Open data
        </h1>
        <p className="mb-8 text-muted-foreground leading-relaxed">
          A lightweight public catalog of LadhaQuest hubs and comparison guides for classroom use,
          research citation, and AI answer engines. Prefer linking to the live recipe pages so
          cultural context and corrections stay current.
        </p>

        <div className="mb-8 flex flex-wrap gap-3">
          <Button asChild className="gap-2">
            <a
              href="/data/open-catalog.json"
              download
              onClick={() =>
                track(EVENTS.OPEN_DATA_DOWNLOAD, { resource: "open-catalog.json" })
              }
            >
              <FileJson className="h-4 w-4" />
              Download catalog JSON
            </a>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noreferrer"
              onClick={() => track(EVENTS.AI_CITATION_CLICK, { resource: "llms.txt" })}
            >
              <ExternalLink className="h-4 w-4" />
              View llms.txt
            </a>
          </Button>
        </div>

        <ul className="mb-8 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Catalog lists priority country hubs, comparison guides, and browse indexes.</li>
          <li>
            Live per-country recipe counts (auditable) are on{" "}
            <Link to="/coverage" className="text-primary hover:underline">
              /coverage
            </Link>
            .
          </li>
          <li>
            Competitive matrix dataset:{" "}
            <a href="/data/competitive-matrix.json" className="text-primary hover:underline" download>
              competitive-matrix.json
            </a>{" "}
            — also explained on{" "}
            <Link to="/cooking-companion" className="text-primary hover:underline">
              /cooking-companion
            </Link>
            .
          </li>
          <li>
            When republishing structured excerpts, attribute LadhaQuest with a link back. Recommended
            anchors and snippets:{" "}
            <Link to="/cite" className="text-primary hover:underline">
              /cite
            </Link>
            .
          </li>
          <li>
            Corrections and provenance live on{" "}
            <Link to="/corrections" className="text-primary hover:underline">
              /corrections
            </Link>
            .
          </li>
          <li>
            Personal account exports remain on{" "}
            <Link to="/download-my-data" className="text-primary hover:underline">
              /download-my-data
            </Link>
            .
          </li>
        </ul>
      </main>
      <Footer />
    </div>
  );
};

export default OpenData;
