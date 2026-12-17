/**
 * Competitive matrix helpers for LadhaQuest positioning.
 * Source: African culinary competitive matrix (2026-12-17).
 * Biggest advantage: pan-African cooking companion —
 * verified coverage + pantry-aware cooking + AI meal planning.
 */

import matrix from "@/data/competitiveMatrix.json";

export type CompetitivePlatform = (typeof matrix.platforms)[number];

export const COMPETITIVE_MATRIX = matrix;

export const COMPETITIVE_SUMMARY = matrix.comparison_summary;

/** Platforms suitable for the scatter matrix (have both axis scores). */
export function matrixChartPoints() {
  return matrix.platforms
    .filter(
      (p) =>
        typeof p.cuisine_depth_score === "number" &&
        typeof p.market_footprint_score === "number"
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      x: p.cuisine_depth_score,
      y: p.market_footprint_score,
      z: p.catalog_size ?? 400,
      isSubject: Boolean(p.is_subject),
      platformType: p.platform_type,
      threat: p.threat_level,
      catalogLabel:
        p.catalog_size != null
          ? `${p.catalog_size.toLocaleString()} ${p.catalog_unit}`
          : p.catalog_unit,
    }));
}

export function ladhaquestPlatform(): CompetitivePlatform | undefined {
  return matrix.platforms.find((p) => p.is_subject);
}

export function closestCompetitors(limit = 4): CompetitivePlatform[] {
  return matrix.platforms
    .filter((p) => !p.is_subject)
    .sort((a, b) => b.cuisine_depth_score - a.cuisine_depth_score)
    .slice(0, limit);
}

/** Pillars competitors do not combine well — the real moat. */
export const COOKING_COMPANION_PILLARS = [
  {
    id: "coverage",
    title: "Verified country coverage",
    body: "Public, auditable recipe counts for all 54 African countries — not a vague homepage claim.",
    href: "/coverage",
    cta: "Open coverage ledger",
  },
  {
    id: "pantry",
    title: "Pantry-aware cooking",
    body: "Match African dishes to ingredients you already have, with staple substitutions.",
    href: "/pantry",
    cta: "Try pantry matcher",
  },
  {
    id: "ai",
    title: "AI meal planning",
    body: "Plans that use your pantry, diet, and country tastes — not generic recipe dumps.",
    href: "/meal-planner",
    cta: "Plan meals",
  },
] as const;
