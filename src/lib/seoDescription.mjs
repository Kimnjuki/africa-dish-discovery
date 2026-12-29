/**
 * SERP description helpers. Bing flags descriptions that are too short;
 * Google typically shows ~150–160 characters. Keep copy specific and honest.
 */

import { resolveRecipeTimes } from "./recipeSchemaTimes.mjs";

export const META_DESC_MIN = 120;
export const META_DESC_MAX = 155;

/**
 * @param {string} text
 * @returns {string}
 */
export function cleanMetaText(text) {
  return String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
export function clipSeoDescription(text, max = META_DESC_MAX) {
  const clean = cleanMetaText(text);
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const sentenceCut = sliced.lastIndexOf(". ");
  const wordCut = sliced.lastIndexOf(" ");
  const cut = sentenceCut >= Math.floor(max * 0.55) ? sentenceCut : wordCut;
  return (cut > Math.floor(max * 0.4) ? sliced.slice(0, cut) : sliced)
    .trim()
    .replace(/[,:;]+$/g, "")
    .replace(/\s+(and|or|with|the|a|an|to|for|of)$/i, "")
    .trim();
}

/**
 * @param {string} text
 * @returns {string}
 */
function asSentence(text) {
  const clean = cleanMetaText(text);
  if (!clean) return "";
  return /[.!?…]$/.test(clean) ? clean : `${clean}.`;
}

/**
 * Clip to whole sentences when possible; otherwise end on a word with an ellipsis
 * so snippets never stop mid-phrase without punctuation.
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
function clipToSentences(text, max = META_DESC_MAX) {
  const clean = cleanMetaText(text);
  if (clean.length <= max) return clean;
  const sentences = clean.match(/[^.!?…]+[.!?…]+(?=\s|$)/g) || [];
  let out = "";
  for (const sentence of sentences) {
    const next = `${out} ${sentence.trim()}`.trim();
    if (next.length > max) break;
    out = next;
  }
  if (out.length >= Math.floor(max * 0.55)) return out;
  return `${clipSeoDescription(clean, max - 1).replace(/[.,:;—–-]+$/g, "").trim()}…`;
}

/**
 * Build a snippet from ordered sentences: the primary text first, then the
 * shortest extras needed to reach META_DESC_MIN without exceeding META_DESC_MAX.
 * Idempotent: feeding the output back in returns the same string.
 * @param {string[]} parts
 * @returns {string}
 */
export function composeSeoDescription(parts) {
  const [primary, ...extras] = parts.map(asSentence).filter(Boolean);
  if (!primary) return "";
  let out = clipToSentences(primary);
  if (out.length >= META_DESC_MIN) return out;
  for (const extra of extras) {
    const have = out.toLowerCase();
    const words = extra.toLowerCase().match(/[a-z]{4,}/g) || [];
    if (have.includes(extra.toLowerCase()) || (words.length && words.every((w) => have.includes(w)))) {
      continue;
    }
    const next = `${out} ${extra}`;
    if (next.length > META_DESC_MAX) continue;
    out = next;
    if (out.length >= META_DESC_MIN) break;
  }
  return out;
}

/**
 * Lengthen a thin description until it is useful in Bing/Google snippets.
 * @param {string} text
 * @param {string} [fallback]
 * @returns {string}
 */
export function ensureSeoDescription(text, fallback = "") {
  return composeSeoDescription([
    text,
    fallback,
    "Ingredients, method, and serving tips.",
    "Step-by-step method.",
  ]);
}

/**
 * Remove filler that older builds appended to recipe summaries
 * ("{name} from {country} with ingredients, method, …"), including clipped
 * and doubled copies, so re-running the shell patchers cannot stack it again.
 * @param {string} summary
 * @param {string} name
 * @returns {string}
 */
export function stripRecipeDescriptionFiller(summary, name) {
  let s = cleanMetaText(summary)
    .replace(/\s*Ingredients, method, substitutions, and serving notes\.?/gi, "")
    .trim();
  const dish = cleanMetaText(name).toLowerCase();
  if (dish.length >= 3) {
    const lower = s.toLowerCase();
    let idx = lower.indexOf(dish, 12);
    while (idx > 0) {
      const before = s.slice(0, idx);
      const after = s.slice(idx + dish.length);
      const appended = /^(?:\s*$|\s+from\b|\s+[—–-]\s)/i.test(after);
      if (appended && !/how to (?:make|cook)\s*$/i.test(before)) {
        s = before.replace(/[\s,;:—–-]+$/g, "").trim();
        break;
      }
      idx = lower.indexOf(dish, idx + dish.length);
    }
  }
  return s;
}

/** Bing's recommended snippet window, applied to recipe pages. */
export const RECIPE_DESC_MIN = 150;
export const RECIPE_DESC_MAX = 160;

/** Import-time summary that says nothing about the dish ("X from Y: ingredients, method, and serving notes…"). */
const PLACEHOLDER_SUMMARY = /^[^.:]+: ingredients, method, and serving notes\b/i;

/** @param {number} mins */
function formatMinutes(mins) {
  if (mins < 90) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/**
 * Facts already shown on the recipe page. Missing values stay null; nothing is defaulted.
 * @param {Record<string, any>|null|undefined} recipe
 * @returns {{ prep: number|null, cook: number|null, servings: number|null, calories: number|null }}
 */
export function recipeDescriptionFacts(recipe) {
  if (!recipe) return { prep: null, cook: null, servings: null, calories: null };
  const times = resolveRecipeTimes(recipe);
  const positive = (v) => (Number(v) > 0 ? Math.round(Number(v)) : null);
  return {
    prep: times.prep,
    cook: times.cook,
    servings: positive(recipe.servings),
    calories: positive(recipe.calories),
  };
}

/**
 * Same facts, read back from a prerendered recipe shell.
 * @param {string} html
 */
export function recipeFactsFromShell(html) {
  const minutes = (key) => {
    const m = html.match(new RegExp(`"${key}"\\s*:\\s*"PT(\\d+)M"`));
    return m ? Number(m[1]) : null;
  };
  const servings = html.match(/<strong>Time:<\/strong>[^<]*?(\d+) servings/);
  const calories = html.match(/"calories"\s*:\s*"([\d.]+) calories"/);
  return {
    prep: minutes("prepTime"),
    cook: minutes("cookTime"),
    servings: servings ? Number(servings[1]) : null,
    calories: calories ? Math.round(Number(calories[1])) : null,
  };
}

/**
 * Bring a recipe description into the 150–160 character window by adding a
 * how-to line and page facts (time, servings, calories). The original text is
 * always kept first. Returns the longest honest version if the window is
 * unreachable. Idempotent.
 * @param {{
 *   text?: string|null, name?: string|null, country?: string|null, curated?: boolean,
 *   facts?: { prep?: number|null, cook?: number|null, servings?: number|null, calories?: number|null }|null,
 * }} input
 * @returns {string}
 */
export function completeRecipeDescription({ text, name, country, facts, curated = false }) {
  const dish = cleanMetaText(name || "this dish");
  const place = cleanMetaText(country || "");
  const from = place && place !== "Africa" ? ` from ${place}` : "";
  let source = cleanMetaText(text || "");
  if (!curated && source.length < RECIPE_DESC_MIN) source = stripRecipeDescriptionFiller(source, dish);
  if (PLACEHOLDER_SUMMARY.test(source)) source = "";
  const base = clipToSentences(
    asSentence(
      source ||
        `How to make ${dish}${from} at home: full ingredient list, step-by-step method, cooking times, and serving tips`
    ),
    RECIPE_DESC_MAX
  );
  if (base.length >= RECIPE_DESC_MIN) return base;

  const { prep, cook, servings, calories } = facts || {};
  const total = (prep || 0) + (cook || 0);
  // Multi-day curing and fermenting are stored as cook time, which reads wrongly in a snippet.
  const hasTime = total > 0 && total <= 480;

  /** @type {{ weight: number, options: string[] }[]} */
  const groups = [
    {
      weight: 4,
      options: /\bmethod\b|\bingredients(?:[,:]| and\b)/i.test(base)
        ? []
        : [
            `How to make ${dish}${from}: ingredients, step-by-step method, and serving tips.`,
            `How to make ${dish}: ingredients, method, and serving tips.`,
            "Ingredients, step-by-step method, and serving tips.",
            "Ingredients, method, and serving tips.",
            "Ingredients and method.",
          ],
    },
    {
      weight: 3,
      options:
        !hasTime || /\bprep (?:time )?\d|\b(?:min|hr) total\b|\bready in \d/i.test(base)
          ? []
          : [
              ...(prep && cook
                ? [
                    `Prep ${formatMinutes(prep)}, cook ${formatMinutes(cook)}.`,
                    `Prep time ${formatMinutes(prep)}, cook time ${formatMinutes(cook)}.`,
                  ]
                : []),
              `Ready in ${formatMinutes(total)}.`,
              `${formatMinutes(total)} total.`,
            ],
    },
    {
      weight: 2,
      options:
        !calories || /\bkcal\b|\bcalories\b/i.test(base)
          ? []
          : [`About ${calories} kcal per serving.`, `~${calories} kcal per serving.`],
    },
    {
      weight: 1,
      options: !servings || /\bserves \d|\bmakes \d+ servings/i.test(base) ? [] : [`Serves ${servings}.`, `Makes ${servings} servings.`],
    },
  ];

  /** @type {{ text: string, score: number }[]} */
  let candidates = [{ text: base, score: 0 }];
  for (const { weight, options } of groups) {
    candidates = candidates.flatMap((c) => [
      c,
      ...options
        .map((option, i) => ({ text: `${c.text} ${option}`, score: c.score + weight - i * 0.1 }))
        .filter((next) => next.text.length <= RECIPE_DESC_MAX),
    ]);
  }
  const inWindow = candidates.filter((c) => c.text.length >= RECIPE_DESC_MIN);
  const best = inWindow.length
    ? inWindow.reduce((a, b) => (b.score > a.score ? b : a))
    : candidates.reduce((a, b) => (b.text.length > a.text.length ? b : a));
  return best.text;
}

/**
 * @param {{ name?: string, country?: string, summary?: string }} recipe
 * @returns {string}
 */
export function recipeSeoDescription(recipe) {
  const name = cleanMetaText(recipe?.name || "this dish");
  const country = cleanMetaText(recipe?.country || "");
  const from = country && country !== "Africa" ? ` from ${country}` : "";
  const summary = stripRecipeDescriptionFiller(recipe?.summary || "", name);
  return composeSeoDescription([
    summary || `${name} is a traditional dish${from}.`,
    `How to make ${name}${from}: ingredients, step-by-step method, and serving tips.`,
    `How to make ${name}: ingredients, method, and serving tips.`,
    "Ingredients, method, and serving tips.",
    "Step-by-step method.",
  ]);
}
