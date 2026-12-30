import { useArticleDateMeta, useContentDates, type ContentDates } from "@/hooks/useContentDates";
import { formatContentDate, isoDay } from "@/lib/contentDates.mjs";

/** Visible "Updated" date from the content ledger, matching the prerendered shell. */
export function UpdatedDate({
  path,
  fallback,
  className = "mb-4 text-sm text-muted-foreground",
}: {
  path: string;
  fallback?: ContentDates;
  className?: string;
}) {
  const { dates, pending } = useContentDates(path);
  const shown = dates || (pending ? null : fallback || null);
  useArticleDateMeta(shown, pending);
  const modified = shown?.dateModified;
  if (!modified || !isoDay(modified)) return null;
  return (
    <p className={className}>
      Updated <time dateTime={isoDay(modified)}>{formatContentDate(modified)}</time>
    </p>
  );
}
