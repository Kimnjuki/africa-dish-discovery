/** Helpers for guided cook mode: timers from prose, ingredient↔step matching. */

const DURATION_PATTERNS: { re: RegExp; toSeconds: (m: RegExpMatchArray) => number }[] = [
  {
    re: /\b(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\b/i,
    toSeconds: (m) => Math.round(((Number(m[1]) + Number(m[2])) / 2) * 3600),
  },
  {
    re: /\b(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(minutes?|mins?|min)\b/i,
    toSeconds: (m) => Math.round(((Number(m[1]) + Number(m[2])) / 2) * 60),
  },
  {
    re: /\b(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\b/i,
    toSeconds: (m) => Math.round(Number(m[1]) * 3600),
  },
  {
    re: /\b(\d+(?:\.\d+)?)\s*(minutes?|mins?|min)\b/i,
    toSeconds: (m) => Math.round(Number(m[1]) * 60),
  },
  {
    re: /\b(\d+(?:\.\d+)?)\s*(seconds?|secs?|sec)\b/i,
    toSeconds: (m) => Math.round(Number(m[1])),
  },
  {
    re: /\b(?:an|one)\s+hour\b/i,
    toSeconds: () => 3600,
  },
  {
    re: /\b(?:a|one)\s+minute\b/i,
    toSeconds: () => 60,
  },
  {
    re: /\bhalf\s+an\s+hour\b|\b30\s*mins?\b/i,
    toSeconds: () => 1800,
  },
  {
    re: /\bovernight\b/i,
    toSeconds: () => 8 * 3600,
  },
];

/** Extract the most relevant cooking timer (seconds) from step prose. */
export function parseDurationSeconds(text: string): number | null {
  if (!text) return null;
  // Prefer explicit cook durations; skip oven temps like "200º C"
  const cleaned = text.replace(/\b\d+\s*°?\s*[CF]\b/gi, " ");
  for (const { re, toSeconds } of DURATION_PATTERNS) {
    const m = cleaned.match(re);
    if (m) {
      const sec = toSeconds(m);
      // Cap overnight-style timers for UI; still useful as a reminder chip
      if (sec > 0 && sec <= 12 * 3600) return sec;
    }
  }
  return null;
}

export function formatCookTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

/** Tokenize an ingredient line into matchable words (skip quantities/units). */
export function ingredientMatchTokens(line: string): string[] {
  const stop = new Set([
    "a", "an", "the", "of", "and", "or", "to", "for", "with", "into", "cup", "cups",
    "tbsp", "tsp", "g", "kg", "ml", "l", "oz", "lb", "dash", "pinch", "optional",
    "fresh", "dried", "large", "small", "medium",
  ]);
  return String(line || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w) && !/^\d/.test(w));
}

/** Indices of ingredients likely used in this step (best-effort NLP-lite). */
export function matchIngredientIndexes(stepText: string, ingredientLines: string[]): number[] {
  const step = stepText.toLowerCase();
  const hits: number[] = [];
  ingredientLines.forEach((line, i) => {
    const tokens = ingredientMatchTokens(line);
    if (!tokens.length) return;
    const matched = tokens.some((t) => step.includes(t));
    if (matched) hits.push(i);
  });
  return hits;
}
