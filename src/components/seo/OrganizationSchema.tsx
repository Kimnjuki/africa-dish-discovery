import { useEffect } from "react";

const SITE = "https://www.ladhaquest.com";

/** Sitewide Organization + WebSite JSON-LD for brand entity SEO. */
export function OrganizationSchema() {
  useEffect(() => {
    const scriptId = "organization-schema";
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${SITE}/#organization`,
          name: "LadhaQuest",
          url: SITE,
          logo: {
            "@type": "ImageObject",
            url: `${SITE}/og-image.jpg`,
          },
          sameAs: [],
          description:
            "Africa-first recipes with local ingredient names, cultural context, and diaspora-friendly cooking guidance.",
        },
        {
          "@type": "WebSite",
          "@id": `${SITE}/#website`,
          url: SITE,
          name: "LadhaQuest",
          publisher: { "@id": `${SITE}/#organization` },
          potentialAction: {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: `${SITE}/recipe-index?q={search_term_string}`,
            },
            "query-input": "required name=search_term_string",
          },
        },
      ],
    };

    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.id = scriptId;
    tag.text = JSON.stringify(schema);
    document.getElementById(scriptId)?.remove();
    document.head.appendChild(tag);
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, []);

  return null;
}
