/**
 * Content-rights quarantine helpers (T01).
 * Until `content_rights_status` is migrated live, detect cookbook-derived rows
 * from tags/history and exclude them from public discovery surfaces.
 */

export type ContentRightsStatus =
  | "original"
  | "licensed"
  | "public_domain"
  | "cc_licensed"
  | "legacy_unreviewed"
  | "needs_review"
  | "quarantined";

export const PUBLIC_CONTENT_RIGHTS: ContentRightsStatus[] = [
  "original",
  "licensed",
  "public_domain",
  "cc_licensed",
  "legacy_unreviewed",
];

const COOKBOOK_RE =
  /everything soup cookbook|b\.?\s*j\.?\s*hanson|michael mina|my egypt|cookbook of uganda|paula wolfert|anissa helou/i;

export type RightsInput = {
  content_rights_status?: string | null;
  tags?: string[] | null;
  history?: string | null;
  category?: string | null;
};

export function isCookbookDerived(recipe: RightsInput): boolean {
  const blob = [
    ...(recipe.tags || []).map(String),
    recipe.history || "",
    recipe.category || "",
  ].join(" ");
  return COOKBOOK_RE.test(blob);
}

/** Whether a recipe may appear in sitemap / search / recommendations. */
export function isPubliclyListable(recipe: RightsInput): boolean {
  const status = (recipe.content_rights_status || "").toLowerCase() as ContentRightsStatus | "";
  if (status === "quarantined" || status === "needs_review") return false;
  if (status && (PUBLIC_CONTENT_RIGHTS as string[]).includes(status)) return true;
  // Column not migrated yet — soft quarantine cookbook-labelled rows.
  if (isCookbookDerived(recipe)) return false;
  return true;
}

export function inferContentRightsStatus(recipe: RightsInput): ContentRightsStatus {
  const existing = recipe.content_rights_status as ContentRightsStatus | null | undefined;
  if (existing) return existing;
  if (isCookbookDerived(recipe)) return "quarantined";
  if (
    recipe.category === "cookbook" ||
    (recipe.tags || []).some((t) => /cookbook/i.test(String(t)))
  ) {
    return "needs_review";
  }
  return "legacy_unreviewed";
}
