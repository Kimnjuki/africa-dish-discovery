import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { BREADCRUMB_SCHEMA_ID, breadcrumbSchema } from "@/lib/recipeBreadcrumbs.mjs";

export interface Crumb {
  label: string;
  href?: string;
}

export const Breadcrumbs = ({ items, path }: { items: Crumb[]; path?: string }) => {
  const jsonLd = breadcrumbSchema(items, path);
  // This trail replaces the one in the prerendered shell.
  useEffect(() => {
    document.getElementById(BREADCRUMB_SCHEMA_ID)?.remove();
  }, []);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          {items.map((c, i) => (
            <li key={`${c.label}-${i}`} className="flex items-center gap-1">
              {c.href ? (
                <Link to={c.href} className="hover:text-foreground transition-colors">
                  {c.label}
                </Link>
              ) : (
                <span className="text-foreground font-medium">{c.label}</span>
              )}
              {i < items.length - 1 && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
};
