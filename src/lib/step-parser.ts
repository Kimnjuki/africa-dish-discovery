/**
 * step-parser.ts
 * Extract duration_seconds from plain-text cooking step phrases.
 *
 * Rules:
 *  - "15 minutes"       → 900
 *  - "1-2 hours"        → 5400  (midpoint: 1.5 h)
 *  - "2-3 minutes"      → 150   (midpoint: 2.5 min)
 *  - "1 hour 30 minutes"→ 5400
 *  - "overnight"        → null  (open-ended)
 *  - "until golden"     → null  (no time unit found)
 *  - > 7 days           → null  (implausible)
 */

/** Maximum credible step duration (7 days in seconds). */
const MAX_DURATION_SECONDS = 604800;

/** Phrases that indicate open-ended / overnight timing – return null. */
const OVERNIGHT_RE = /\b(overnight|until morning|rest overnight|leave overnight|soak overnight)\b/i;

/** Optionally-ranged hour pattern: "1 hour", "1-2 hours", "1 to 2 hours". */
const HOUR_RE = /(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*hours?|(\d+(?:\.\d+)?)\s*hours?/i;

/** Optionally-ranged minute pattern. */
const MINUTE_RE = /(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*min(?:utes?)?|(\d+(?:\.\d+)?)\s*min(?:utes?)?/i;

/** Optionally-ranged second pattern. */
const SECOND_RE = /(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*sec(?:onds?)?|(\d+(?:\.\d+)?)\s*sec(?:onds?)?/i;

/** Return the numerical midpoint of a range (or the value itself if no range). */
function mid(lo: number, hi?: number): number {
  return hi !== undefined ? (lo + hi) / 2 : lo;
}

/**
 * Parse a free-text cooking phrase and return its duration in seconds.
 * Returns `null` for open-ended phrases ("overnight") or when no time unit
 * is found.
 */
export function parseDurationSeconds(phrase: string): number | null {
  if (!phrase || !phrase.trim()) return null;

  // Open-ended: overnight / until X → no numeric duration
  if (OVERNIGHT_RE.test(phrase)) return null;

  let totalSeconds = 0;

  const hm = phrase.match(HOUR_RE);
  if (hm) {
    // Groups 1 & 2 are the ranged form; group 3 is the singular form
    const lo = parseFloat(hm[1] ?? hm[3]);
    const hi = hm[2] !== undefined ? parseFloat(hm[2]) : undefined;
    totalSeconds += mid(lo, hi) * 3600;
  }

  const mm = phrase.match(MINUTE_RE);
  if (mm) {
    const lo = parseFloat(mm[1] ?? mm[3]);
    const hi = mm[2] !== undefined ? parseFloat(mm[2]) : undefined;
    totalSeconds += mid(lo, hi) * 60;
  }

  const sm = phrase.match(SECOND_RE);
  if (sm) {
    const lo = parseFloat(sm[1] ?? sm[3]);
    const hi = sm[2] !== undefined ? parseFloat(sm[2]) : undefined;
    totalSeconds += mid(lo, hi);
  }

  if (totalSeconds === 0) return null;
  if (totalSeconds > MAX_DURATION_SECONDS) return null;

  return Math.round(totalSeconds);
}

/** Full result object – seconds plus the original source phrase. */
export interface ParsedDuration {
  seconds: number | null;
  source: string;
}

/** Convenience wrapper that bundles parsed seconds with the original phrase. */
export function parseDuration(phrase: string): ParsedDuration {
  return { seconds: parseDurationSeconds(phrase), source: phrase };
}
