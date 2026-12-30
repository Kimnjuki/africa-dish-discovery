import { Link } from "react-router-dom";
import { RELATED_LINKS_HEADING, relatedLinks } from "@/lib/relatedLinks.mjs";

/** Curated links for this page. The prerendered shell carries the same list. */
export function RelatedLinks({ path, className = "mt-10" }: { path: string; className?: string }) {
  const links = relatedLinks(path);
  if (!links.length) return null;
  return (
    <nav aria-label={RELATED_LINKS_HEADING} className={className}>
      <h2 className="mb-3 text-lg font-semibold">{RELATED_LINKS_HEADING}</h2>
      <ul className="space-y-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link to={l.href} className="text-primary hover:underline">{l.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
