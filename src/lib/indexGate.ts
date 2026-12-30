/**
 * Indexation / publish quality gate (growth playbook T-A3 / R0-3).
 * Used by admin upload paths and as a checklist for editorial publish.
 */

// The content-quality gate lives in plain JS so the build scripts can run the same rules.
export {
  evaluatePublishGate,
  publishGateBlocks,
  PUBLISH_GATE_ENFORCED,
  PUBLISH_GATE_RULES,
  SIMPLE_RECIPE_EXCEPTIONS,
} from "./publishGate.mjs";

const IMPORT_ARTEFACT_SUFFIXES = ["-egypt-mina", "-mina"] as const;

export type IndexGateInput = {
  slug?: string | null;
  name?: string | null;
  summary?: string | null;
  is_african?: boolean | null;
  continent?: string | null;
  image_url?: string | null;
  ingredients?: unknown;
  steps?: unknown;
  verification_status?: string | null;
};

export type IndexGateResult = {
  ok: boolean;
  indexable: boolean;
  errors: string[];
  warnings: string[];
};

function wordCount(text: string): number {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function hasList(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

/** Import artefact slugs that must never be newly created. */
export function isImportArtefactSlug(slug: string | null | undefined): boolean {
  const s = String(slug || "")
    .trim()
    .toLowerCase();
  if (!s) return false;
  return IMPORT_ARTEFACT_SUFFIXES.some((suf) => s.endsWith(suf));
}

/**
 * Strip known import suffixes for candidate canonical slugs.
 * Does not prove the base slug exists in the DB.
 */
export function stripImportArtefactSuffix(slug: string): string {
  let s = String(slug || "")
    .trim()
    .toLowerCase();
  for (const suf of IMPORT_ARTEFACT_SUFFIXES) {
    if (s.endsWith(suf) && s.length > suf.length + 3) {
      s = s.slice(0, -suf.length);
      break;
    }
  }
  return s;
}

/** Normalize a proposed recipe slug: ascii-ish, lowercase, no import suffixes. */
export function sanitizeRecipeSlug(raw: string): string {
  const stripped = stripImportArtefactSuffix(raw);
  return stripped
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Soft publish checklist. `ok` = allowed to insert at all;
 * `indexable` = may be left without noindex once live.
 */
export function evaluateIndexGate(input: IndexGateInput): IndexGateResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const slug = String(input.slug || "").trim();

  if (!slug) errors.push("slug is required");
  if (isImportArtefactSlug(slug)) {
    errors.push("slug must not end with an import artefact suffix (-egypt-mina / -mina)");
  }
  if (!String(input.name || "").trim()) errors.push("name is required");

  const african =
    input.is_african === true ||
    String(input.continent || "")
      .trim()
      .toLowerCase() === "africa";
  if (!african) {
    warnings.push("is_african is false — page will be noindex in organic search");
  }

  const summaryWords = wordCount(input.summary || "");
  if (summaryWords < 40) {
    warnings.push(`summary is thin (${summaryWords} words; aim for ≥40, ideally ≥120)`);
  }

  if (!input.image_url) warnings.push("missing image_url");
  if (!hasList(input.ingredients)) errors.push("ingredients required");
  if (!hasList(input.steps)) errors.push("steps required");

  const ingredientCount = Array.isArray(input.ingredients) ? input.ingredients.length : 0;
  const stepCount = Array.isArray(input.steps) ? input.steps.length : 0;
  if (ingredientCount > 0 && ingredientCount < 3) {
    warnings.push(`only ${ingredientCount} ingredients — aim for ≥3 for a cookable method`);
  }
  if (stepCount > 0 && stepCount < 3) {
    warnings.push(`only ${stepCount} steps — aim for ≥3 for indexable how-to quality`);
  }

  const status = String(input.verification_status || "")
    .trim()
    .toLowerCase();
  if (status === "draft") {
    warnings.push("verification_status is draft — keep noindex until reviewed");
  }

  const indexable =
    errors.length === 0 &&
    african &&
    summaryWords >= 40 &&
    Boolean(input.image_url) &&
    ingredientCount >= 3 &&
    stepCount >= 3 &&
    status !== "draft";

  return {
    ok: errors.length === 0,
    indexable,
    errors,
    warnings,
  };
}
