/**
 * Friendly handling for unique-violation (SQLSTATE 23505) — T16.
 */

export type PgLikeError = {
  code?: string;
  message?: string;
  details?: string;
};

export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as PgLikeError;
  return e.code === "23505";
}

export function uniqueViolationMessage(
  error: unknown,
  fallback: string
): string {
  if (!isUniqueViolation(error)) {
    if (error && typeof error === "object" && "message" in error) {
      const m = (error as PgLikeError).message;
      if (m) return m;
    }
    return fallback;
  }
  const msg = String((error as PgLikeError).message || "").toLowerCase();
  if (msg.includes("favorite")) return "Already in favorites";
  if (msg.includes("review")) return "You already reviewed this recipe";
  if (msg.includes("badge")) return "You already have this badge";
  if (msg.includes("stamp") || msg.includes("passport")) {
    return "Stamp already earned for this dish";
  }
  return fallback;
}
