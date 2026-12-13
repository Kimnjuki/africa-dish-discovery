/**
 * Shared pantry input validation (T30) — client + server.
 */

const STOP = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "with",
  "for",
  "to",
  "in",
  "on",
  "some",
  "rich",
  "tender",
  "fresh",
  "spiced",
  "marinated",
  "creamy",
  "juicy",
  "black",
  "white",
]);

export function pantryInputIsValid(raw: string | null | undefined): boolean {
  if (raw == null) return false;
  const text = String(raw).trim();
  if (text.length < 2 || text.length > 60) return false;
  if (/[,;\n]/.test(text)) return false;
  if (/\.$/.test(text)) return false;
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 4) return false;

  const lower = words.map((w) => w.toLowerCase().replace(/[^a-z'-]/g, ""));
  if (lower.every((w) => !w || STOP.has(w))) return false;
  if (/^(a|an|the)\b/i.test(text)) return false;

  const stopCount = lower.filter((w) => STOP.has(w)).length;
  // Prose-like adjective stacks: "tender marinated chicken", "spiced tomato-butter cream sauce"
  if (stopCount >= 2) return false;

  return true;
}

export function sanitizePantryName(raw: string): string | null {
  const cleaned = String(raw || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "");
  if (!pantryInputIsValid(cleaned)) return null;
  return cleaned;
}
