import { useEffect } from "react";
import { BRAND, brandSameAs } from "@/lib/brandProfiles";

const SITE = BRAND.url;

/** Sitewide Organization + WebSite JSON-LD for brand entity SEO. */
export function OrganizationSchema() {
  useEffect(() => {
    const scriptId = "organization-schema";
    const sameAs = brandSameAs();
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${SITE}/#organization`,
          name: BRAND.name,
          alternateName: BRAND.alternateName,
          url: SITE,
          logo: {
            "@type": "ImageObject",
            name: `${BRAND.name} logo`,
            url: `${SITE}/og-image.jpg`,
          },
          sameAs,
          description: BRAND.description,
          email: BRAND.email,
          address: {
            "@type": "PostalAddress",
            addressLocality: BRAND.location.locality,
            addressCountry: BRAND.location.countryCode,
          },
          areaServed: "Worldwide",
        },
        {
          "@type": "WebSite",
          "@id": `${SITE}/#website`,
          url: SITE,
          name: BRAND.name,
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
