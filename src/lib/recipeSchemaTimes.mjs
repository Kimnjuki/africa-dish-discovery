/**
 * Resolve prep/cook/total minutes for Recipe JSON-LD.
 * Never invents cook times: uses DB fields, then step-derived minutes,
 * then PT0M only when steps are clearly no-cook assembly.
 */

const COOK_VERBS =
  /\b(cook|fry|bake|roast|grill|simmer|boil|saute|sauté|steam|broil|poach|blanch|heat|sweat|toast|char|reduce|whiten|deep[- ]fry|pan[- ]fry|air[- ]fry|microwave|oven)\b/i;

const NO_COOK_HINT =
  /\b(no[- ]cook|serve (cold|chilled|at room temperature)|mix (together|well)|toss|assemble|rehydrate|soak|combine|stir to combine)\b/i;

/**
 * @param {unknown} steps
 * @returns {string[]}
 */
function stepTexts(steps) {
  if (!steps) return [];
  const list = Array.isArray(steps)
    ? steps
    : typeof steps === "string"
      ? (() => {
          try {
            const parsed = JSON.parse(steps);
            return Array.isArray(parsed) ? parsed : [steps];
          } catch {
            return steps.split(/\n+/);
          }
        })()
      : [];

  return list
    .map((step) => {
      if (typeof step === "string") return step.trim();
      if (!step || typeof step !== "object") return "";
      const dur = step.duration ?? step.time;
      const base = String(
        step.text || step.instruction || step.description || step.name || ""
      ).trim();
      if (dur != null && Number(dur) > 0 && base) {
        return `${base} (${Number(dur)} minutes)`;
      }
      if (dur != null && Number(dur) > 0) return `${Number(dur)} minutes`;
      return base;
    })
    .filter(Boolean);
}

/**
 * Sum explicit minute mentions in step text (e.g. "about 4 minutes", "cook 20 min").
 * Caps per mention and total so outliers don't dominate.
 * @param {string[]} texts
 * @returns {number}
 */
export function estimateCookMinutesFromSteps(texts) {
  let total = 0;
  for (const text of texts) {
    const re =
      /(?:about|around|approx(?:imately)?|for|another)?\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|min\b)/gi;
    const single =
      /(?:about|around|approx(?:imately)?|for|another)?\s*(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|min\b)/gi;

    let matchedRange = false;
    for (const m of text.matchAll(re)) {
      matchedRange = true;
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (Number.isFinite(a) && Number.isFinite(b)) {
        total += Math.min(180, Math.round((a + b) / 2));
      }
    }
    if (matchedRange) continue;

    for (const m of text.matchAll(single)) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > 0) total += Math.min(180, Math.round(n));
    }

    // Hours
    for (const m of text.matchAll(
      /(?:about|around|for)?\s*(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/gi
    )) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > 0) total += Math.min(480, Math.round(n * 60));
    }
  }
  return Math.min(480, total);
}

/**
 * @param {string[]} texts
 */
export function isLikelyNoCook(texts) {
  if (!texts.length) return false;
  const blob = texts.join(" ");
  if (COOK_VERBS.test(blob)) return false;
  return NO_COOK_HINT.test(blob) || texts.length <= 4;
}

/**
 * @param {{
 *   prep_time?: number|null,
 *   prep_time_minutes?: number|null,
 *   cook_time?: number|null,
 *   cook_time_minutes?: number|null,
 *   steps?: unknown,
 * }} recipe
 * @returns {{ prep: number|null, cook: number|null, total: number|null, cookIsZero: boolean }}
 */
export function resolveRecipeTimes(recipe) {
  // *_minutes are canonical (T12); prep_time / cook_time are write-blocked and go stale.
  const prepRaw = Number(recipe?.prep_time_minutes ?? recipe?.prep_time ?? 0);
  const cookRaw = Number(recipe?.cook_time_minutes ?? recipe?.cook_time ?? 0);
  const prep = Number.isFinite(prepRaw) && prepRaw > 0 ? Math.round(prepRaw) : null;

  let cook = Number.isFinite(cookRaw) && cookRaw > 0 ? Math.round(cookRaw) : null;
  let cookIsZero = false;

  if (cook == null) {
    const texts = stepTexts(recipe?.steps);
    const estimated = estimateCookMinutesFromSteps(texts);
    if (estimated > 0) {
      cook = estimated;
    } else if (isLikelyNoCook(texts) || (recipe?.cook_time_minutes === 0 && !COOK_VERBS.test(texts.join(" ").replace(/\b(less|more|extra|milder) heat\b/gi, "")))) {
      cook = 0;
      cookIsZero = true;
    }
  }

  const total =
    prep != null || cook != null
      ? (prep || 0) + (cook && cook > 0 ? cook : 0)
      : null;

  return { prep, cook, total: total && total > 0 ? total : null, cookIsZero };
}

/**
 * @param {number|null|undefined} minutes
 * @param {{ allowZero?: boolean }} [opts]
 */
export function toIsoDuration(minutes, opts = {}) {
  if (minutes == null || Number.isNaN(Number(minutes))) return undefined;
  const n = Number(minutes);
  if (n < 0) return undefined;
  if (n === 0) return opts.allowZero ? "PT0M" : undefined;
  return `PT${Math.round(n)}M`;
}
