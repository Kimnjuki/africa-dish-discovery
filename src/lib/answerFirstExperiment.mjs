/**
 * Answer-first recipe template experiment (R1-4).
 * Deterministic bucketing so ~50% of traffic keeps the compact direct-answer
 * block; treatment can later expand copy without undoing measurement.
 */

export const ANSWER_FIRST_EXPERIMENT_ID = "answer-first-v1";

/**
 * @param {string} slug
 */
export function answerFirstBucketScore(slug) {
  const s = String(slug || "");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * @param {string} slug
 * @returns {"treatment"|"holdout"}
 */
export function answerFirstArm(slug) {
  return answerFirstBucketScore(slug) >= 0.5 ? "treatment" : "holdout";
}

/** Whether to show the expanded answer-first block. */
export function showAnswerFirstTreatment(slug) {
  return answerFirstArm(slug) === "treatment";
}
