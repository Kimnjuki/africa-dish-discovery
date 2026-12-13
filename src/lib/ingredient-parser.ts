/**
 * Pure ingredient line parser (T13).
 * Parses string or object JSONB lines into structured fields.
 */

export type IngredientLineInput =
  | string
  | {
      name?: string | null;
      item?: string | null;
      ingredient?: string | null;
      text?: string | null;
      quantity?: string | number | null;
      amount?: string | number | null;
      unit?: string | null;
      is_optional?: boolean | null;
      preparation_note?: string | null;
      display_text?: string | null;
      group?: string | null;
      group_label?: string | null;
    };

export type ParsedIngredientLine = {
  quantity_numeric: number | null;
  quantity_max: number | null;
  unit_normalized: string | null;
  name: string;
  preparation_note: string | null;
  alternatives: string[];
  is_optional: boolean;
  resolution_status: "resolved" | "needs_match" | "needs_review";
  raw_text: string;
  group_label: string | null;
  parse_confidence: number;
};

const FRACTIONS: Record<string, number> = {
  "½": 0.5,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "¼": 0.25,
  "¾": 0.75,
  "⅕": 0.2,
  "⅖": 0.4,
  "⅗": 0.6,
  "⅘": 0.8,
  "⅙": 1 / 6,
  "⅚": 5 / 6,
  "⅛": 0.125,
  "⅜": 0.375,
  "⅝": 0.625,
  "⅞": 0.875,
};

const UNIT_ALIASES: Record<string, string> = {
  g: "g",
  gr: "g",
  gram: "g",
  grams: "g",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  ml: "ml",
  milliliter: "ml",
  millilitre: "ml",
  milliliters: "ml",
  millilitres: "ml",
  l: "l",
  liter: "l",
  litre: "l",
  liters: "l",
  litres: "l",
  tsp: "tsp",
  tsps: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  "c. a cafe": "tsp",
  "c a cafe": "tsp",
  "c.à.café": "tsp",
  "c.a.cafe": "tsp",
  tbsp: "tbsp",
  tbsps: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  "c. a soupe": "tbsp",
  "c a soupe": "tbsp",
  "c.à.soupe": "tbsp",
  "c.a.soupe": "tbsp",
  cup: "cup",
  cups: "cup",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  pinch: "pinch",
  pinches: "pinch",
  pincee: "pinch",
  pincée: "pinch",
  handful: "handful",
  handfuls: "handful",
  bunch: "bunch",
  bunches: "bunch",
  clove: "clove",
  cloves: "clove",
  gousse: "clove",
  gousses: "clove",
  piece: "piece",
  pieces: "piece",
  pc: "piece",
  pcs: "piece",
  can: "can",
  cans: "can",
  tin: "tin",
  tins: "tin",
};

const SIZE_WORDS = new Set(["small", "medium", "large", "extra-large", "xl", "big"]);
const OPTIONAL_PHRASES =
  /\b(to taste|for frying|for dusting|for serving|for boiling|optional)\b/i;

const COUNTABLE_UNITS = new Set([
  "onion",
  "onions",
  "tomato",
  "tomatoes",
  "egg",
  "eggs",
  "clove",
  "cloves",
  "lemon",
  "lemons",
  "lime",
  "limes",
]);

function fixUnicodeEscapes(input: string): string {
  let t = input;
  // Literal escaped sequences like \\u00e9 in stored JSON text
  while (/\\u[0-9a-fA-F]{4}/.test(t)) {
    t = t.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16))
    );
  }
  return t;
}

function parseNumberToken(token: string): number | null {
  const t = token.trim();
  if (!t) return null;
  if (FRACTIONS[t] != null) return FRACTIONS[t];
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  }
  const frac = t.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function normalizeUnit(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const key = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();
  // restore dotted cafe/soupe forms for lookup
  const compact = key.replace(/\s+/g, " ");
  return UNIT_ALIASES[compact] || UNIT_ALIASES[key] || null;
}

function singularize(name: string): string {
  const n = name.trim().toLowerCase();
  const map: Record<string, string> = {
    onions: "onion",
    tomatoes: "tomato",
    cloves: "clove",
    eggs: "egg",
    potatoes: "potato",
    leaves: "leaf",
    fillets: "fillet",
  };
  if (map[n]) return map[n];
  if (n.endsWith("ies") && n.length > 4) return `${n.slice(0, -3)}y`;
  if (n.endsWith("oes") && n.length > 4) return n.slice(0, -2);
  if (n.endsWith("ses") && n.length > 4) return n.slice(0, -2);
  if (n.endsWith("s") && !n.endsWith("ss") && n.length > 3) return n.slice(0, -1);
  return name.trim();
}

function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

function extractAlternativesFromParen(text: string): {
  core: string;
  alternatives: string[];
  noteParts: string[];
} {
  const alternatives: string[] = [];
  const noteParts: string[] = [];
  let core = text;

  core = core.replace(/\(([^)]+)\)/g, (_, inner: string) => {
    const body = inner.trim();
    if (/\bor\b/i.test(body) || body.includes("/")) {
      const parts = body
        .split(/\bor\b|\//i)
        .map((p) => p.trim())
        .filter(Boolean);
      alternatives.push(...parts);
      return " ";
    }
    noteParts.push(body);
    return " ";
  });

  return { core: cleanName(core), alternatives, noteParts };
}

function toRawText(input: IngredientLineInput): string {
  if (typeof input === "string") return fixUnicodeEscapes(input).trim();
  if (input.display_text) return fixUnicodeEscapes(String(input.display_text)).trim();
  const qty = input.quantity ?? input.amount;
  const name = input.name || input.item || input.ingredient || input.text || "";
  return fixUnicodeEscapes([qty, input.unit, name].filter((x) => x != null && String(x).trim() !== "").join(" ")).trim();
}

/**
 * Parse one legacy ingredients[] entry into structured fields.
 */
export function parseIngredientLine(input: IngredientLineInput): ParsedIngredientLine | null {
  const raw_text = toRawText(input);
  if (!raw_text) return null;

  let quantity_numeric: number | null = null;
  let quantity_max: number | null = null;
  let unit_normalized: string | null = null;
  let name = "";
  let preparation_note: string | null = null;
  let alternatives: string[] = [];
  let is_optional = false;
  let resolution_status: ParsedIngredientLine["resolution_status"] = "resolved";
  let group_label: string | null = null;
  let parse_confidence = 0.85;

  if (typeof input !== "string") {
    is_optional = Boolean(input.is_optional);
    group_label = (input.group_label || input.group || null) as string | null;
    if (input.preparation_note) preparation_note = String(input.preparation_note);

    const qtyRaw = input.quantity ?? input.amount;
    if (qtyRaw != null && String(qtyRaw).trim() !== "") {
      const asStr = String(qtyRaw).trim();
      const range = asStr.match(/^(\S+)\s*-\s*(\S+)$/);
      if (range) {
        quantity_numeric = parseNumberToken(range[1]);
        quantity_max = parseNumberToken(range[2]);
      } else {
        quantity_numeric = parseNumberToken(asStr);
      }
    }
    unit_normalized = normalizeUnit(input.unit || undefined);
    name = String(input.name || input.item || input.ingredient || input.text || "").trim();

    // Slash alternatives on object name
    if (name.includes("/")) {
      const parts = name.split("/").map((p) => p.trim()).filter(Boolean);
      name = parts[0] || name;
      alternatives = parts.slice(1);
      resolution_status = "needs_review";
      parse_confidence = 0.7;
    }

    // If object fields incomplete, fall through to string parse of raw
    if (!name || (quantity_numeric == null && !unit_normalized && typeof qtyRaw === "string" && qtyRaw.includes(" "))) {
      return parseIngredientLine(raw_text);
    }

    // If we only got a bare name with empty qty, still try string parse for richer notes
    if (!quantity_numeric && !unit_normalized && raw_text && raw_text !== name) {
      const fromString = parseIngredientLine(raw_text);
      if (fromString) {
        return {
          ...fromString,
          is_optional: is_optional || fromString.is_optional,
          group_label: group_label || fromString.group_label,
          alternatives: alternatives.length ? alternatives : fromString.alternatives,
          resolution_status:
            resolution_status === "needs_review"
              ? "needs_review"
              : fromString.resolution_status,
        };
      }
    }

    name = cleanName(name);
    if (!name) return null;
    return {
      quantity_numeric,
      quantity_max,
      unit_normalized,
      name,
      preparation_note,
      alternatives,
      is_optional,
      resolution_status,
      raw_text,
      group_label,
      parse_confidence,
    };
  }

  // ---- string path ----
  let text = fixUnicodeEscapes(input).trim();

  // Glued units: 1kg, 200g, 2cups
  text = text.replace(
    /^(\d+(?:[./]\d+)?|[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])\s*(kg|g|ml|l|oz|lb|tsp|tbsp|cups?)\b/i,
    "$1 $2"
  );

  if (OPTIONAL_PHRASES.test(text)) {
    is_optional = /\boptional\b/i.test(text) ? true : false;
  }

  // Leading quantity / range
  const qtyRe =
    /^((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])(?:\s*-\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]))?)\s*/;
  const qtyMatch = text.match(qtyRe);
  if (qtyMatch) {
    const token = qtyMatch[1];
    const range = token.match(/^(.+?)\s*-\s*(.+)$/);
    if (range) {
      quantity_numeric = parseNumberToken(range[1]);
      quantity_max = parseNumberToken(range[2]);
    } else {
      quantity_numeric = parseNumberToken(token);
    }
    text = text.slice(qtyMatch[0].length);
  }

  // Unit at start
  const unitRe =
    /^(kg|g|ml|l|oz|lbs?|pounds?|ounces?|cups?|tbsps?|tablespoons?|tsps?|teaspoons?|pinch(?:es)?|pincee|pincée|handfuls?|bunches?|cloves?|gousses?|pieces?|pcs?|cans?|tins?|c\.\s*a\s*(?:cafe|soupe)|c\.\s*à\.\s*(?:café|soupe))\b\s*/i;
  const unitMatch = text.match(unitRe);
  if (unitMatch) {
    unit_normalized = normalizeUnit(unitMatch[1]);
    text = text.slice(unitMatch[0].length);
  }

  // Parenthetical alternatives / notes
  const paren = extractAlternativesFromParen(text);
  text = paren.core;
  alternatives = paren.alternatives;
  const noteParts = [...paren.noteParts];

  // Comma preparation note
  const commaIdx = text.indexOf(",");
  if (commaIdx >= 0) {
    noteParts.push(text.slice(commaIdx + 1).trim());
    text = text.slice(0, commaIdx).trim();
  }

  // Trailing purpose phrases
  const purpose = text.match(/\s+(to taste|for frying|for dusting|for serving|for boiling)\s*$/i);
  if (purpose) {
    noteParts.push(purpose[1].toLowerCase());
    text = text.slice(0, purpose.index).trim();
  }

  // Size adjectives → note; countable default unit = piece
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && SIZE_WORDS.has(words[0].toLowerCase())) {
    noteParts.unshift(words[0].toLowerCase());
    words.shift();
    text = words.join(" ");
    if (!unit_normalized && quantity_numeric != null) {
      const head = singularize(words[0] || "");
      if (COUNTABLE_UNITS.has((words[0] || "").toLowerCase()) || COUNTABLE_UNITS.has(head)) {
        unit_normalized = "piece";
      }
    }
  } else if (
    !unit_normalized &&
    quantity_numeric != null &&
    words.length === 1 &&
    COUNTABLE_UNITS.has(words[0].toLowerCase())
  ) {
    unit_normalized = "piece";
  }

  // Slash alternatives in remaining name
  if (text.includes("/")) {
    const parts = text.split("/").map((p) => p.trim()).filter(Boolean);
    text = parts[0] || text;
    alternatives = [...alternatives, ...parts.slice(1)];
    resolution_status = "needs_review";
    parse_confidence = 0.7;
  }

  name = cleanName(text);
  // Prefer singular for simple countables (onions → onion)
  if (unit_normalized === "piece" || COUNTABLE_UNITS.has(name.toLowerCase())) {
    name = singularize(name);
  }

  if (!name) return null;

  if (noteParts.length) {
    preparation_note = noteParts.filter(Boolean).join("; ");
  }

  if (alternatives.length && resolution_status === "resolved") {
    // alternatives present but still auto-resolvable on primary name
    parse_confidence = Math.min(parse_confidence, 0.9);
  }

  return {
    quantity_numeric,
    quantity_max,
    unit_normalized,
    name,
    preparation_note,
    alternatives,
    is_optional,
    resolution_status,
    raw_text,
    group_label: null,
    parse_confidence,
  };
}
