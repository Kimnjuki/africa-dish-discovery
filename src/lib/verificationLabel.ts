export interface VerificationLabel {
  label: string;
  detail: string;
}

/**
 * Plain-language verification badge. Status strings in the database stay
 * internal; the page explains what a cook can trust.
 */
export function verificationLabel(
  status?: string | null,
  authentic?: boolean | null
): VerificationLabel | null {
  if (authentic) {
    return {
      label: "Chef verified",
      detail:
        "A named reviewer marked this recipe authentic. The method and cultural notes were checked.",
    };
  }
  const normalized = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  if (!normalized) return null;
  if (normalized === "draft") {
    return {
      label: "Draft",
      detail: "This entry is still being checked. Treat the method as incomplete.",
    };
  }
  if (normalized === "documented" || normalized === "community") {
    return {
      label: "Community documented",
      detail: "Sources are recorded. A regional reviewer has not signed off yet.",
    };
  }
  if (normalized === "reviewed") {
    return {
      label: "Reviewed",
      detail:
        "Passed the editorial checklist: ingredients, steps, and cultural notes are present.",
    };
  }
  if (/elder|chef|verified|authentic/.test(normalized)) {
    return {
      label: "Chef verified",
      detail:
        "A named reviewer marked this recipe authentic. The method and cultural notes were checked.",
    };
  }
  return {
    label: normalized.replace(/_/g, " "),
    detail: "The editorial team recorded a verification status for this recipe.",
  };
}
