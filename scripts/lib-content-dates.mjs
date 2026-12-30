/**
 * Ledger of when each page's main content last changed: { "/path": { hash, datePublished, dateModified } }.
 * dateModified moves only when the hash of the main content moves.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getRecipeSeoEnrichment } from "../src/lib/recipeSeoEnrichment.mjs";
import { recipeModifiedDate } from "../src/lib/recipeModifiedDate.mjs";
import { INITIAL_RECIPE_ID } from "../src/lib/initialRecipe.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const LEDGER_FILE = resolve(root, "data/content-dates.json");

export function readLedger(file = LEDGER_FILE) {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

/** One line per page, sorted, so diffs show only what changed. */
export function serializeLedger(ledger) {
  const lines = Object.keys(ledger).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(ledger[k])}`);
  return `{\n${lines.join(",\n")}\n}\n`;
}

export function writeLedger(ledger, file = LEDGER_FILE) {
  const next = serializeLedger(ledger);
  if (!existsSync(file) || readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== next) writeFileSync(file, next);
}

const text = (html) =>
  String(html || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const stable = (v) =>
  Array.isArray(v)
    ? v.map(stable)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])]))
      : typeof v === "string"
        ? v.replace(/\s+/g, " ").trim()
        : (v ?? null);

export function embeddedRecipe(html) {
  const m = html.match(new RegExp(`<script type="application/json" id="${INITIAL_RECIPE_ID}">([\\s\\S]*?)</script>`));
  return m ? JSON.parse(m[1]).recipe : null;
}

const RECIPE_FIELDS = [
  "name", "country", "category", "summary", "brief_description", "history", "safety_notes",
  "ingredients", "steps", "servings", "calories", "protein", "carbs", "fats",
];

/** Headings of blocks that only link elsewhere. */
const LINK_BLOCK =
  /<h2>(?:Explore LadhaQuest|Explore related pages|Explore related dishes|Related guides|Related reading|More lessons|More collections|More rankings|More from the blog|Featured recipes|Keep cooking|More ways to explore [^<]*)<\/h2>\s*<ul>[\s\S]*?<\/ul>/g;

/** Pages whose list of links is the content itself. */
const isListing = (path) =>
  /^\/(country|collections)\//.test(path) || ["/recipe-index", "/blog", "/academy", "/collections", "/guides", "/countries", "/best"].includes(path);

/** The main content of a shell, without navigation, related links, images or dates. */
export function mainContent(path, html) {
  const title = text(html.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
  const description = text(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1]);
  if (path.startsWith("/recipe/")) {
    const recipe = embeddedRecipe(html);
    if (recipe) {
      return stable({
        title,
        description,
        ...Object.fromEntries(RECIPE_FIELDS.map((k) => [k, recipe[k]])),
        faqs: getRecipeSeoEnrichment(path.slice("/recipe/".length))?.faqs || [],
      });
    }
  }
  let main = html.match(/<main>([\s\S]*?)<\/main>/)?.[1] || "";
  main = main
    .replace(LINK_BLOCK, "")
    .replace(/<nav[\s\S]*?<\/nav>/g, "")
    .replace(/<p data-lq-updated>[\s\S]*?<\/p>/g, "")
    .replace(/<p><strong>Published:<\/strong>[\s\S]*?<\/p>/g, "");
  const listed = [];
  // Lists made only of links: content on listing pages, navigation elsewhere.
  main = main.replace(/<ul>((?:\s*<li><a [^>]*>[^<]*<\/a>(?: — [^<]*)?<\/li>)*)\s*<\/ul>/g, (all, items) => {
    if (isListing(path)) for (const m of items.matchAll(/<li><a href="([^"]*)">([\s\S]*?)<\/li>/g)) listed.push(`${m[1]} ${text(m[2])}`);
    return "";
  });
  // Paragraphs that are nothing but links.
  main = main.replace(/<p>((?:\s|<a [^>]*>[\s\S]*?<\/a>|·)*)<\/p>/g, "");
  return stable({ title, description, body: text(main), listed: listed.sort() });
}

export function contentHash(path, html) {
  return createHash("sha256").update(JSON.stringify(mainContent(path, html))).digest("hex").slice(0, 16);
}

/** Dates the content source itself records, used to seed new entries. */
export function sourceDates(path, html) {
  if (path.startsWith("/recipe/")) {
    const recipe = embeddedRecipe(html);
    if (recipe) return { published: recipe.created_at || null, modified: recipeModifiedDate(recipe), edited: recipe.updated_at || null };
  }
  if (path.startsWith("/blog/")) {
    for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      const o = JSON.parse(m[1]);
      if (o["@type"] === "BlogPosting") return { published: o.datePublished || null, modified: o.dateModified || o.datePublished || null, edited: o.dateModified || null };
    }
  }
  return { published: null, modified: null, edited: null };
}

const later = (a, b) => Boolean(a) && Date.parse(a) > Date.parse(b);

/**
 * @param {{hash?:string,datePublished?:string|null,dateModified?:string}|undefined} prev
 * @param {string} hash
 * @param {{published?:string|null,modified?:string|null,edited?:string|null}} source
 * @param {string} today
 */
export function nextEntry(prev, hash, source, today) {
  if (!prev) {
    const datePublished = source.published || (source.modified ? null : today);
    let dateModified = source.modified || datePublished || today;
    if (later(datePublished, dateModified)) dateModified = datePublished;
    return { hash, datePublished, dateModified };
  }
  // Seeded without a hash, or unchanged.
  if (!prev.hash || prev.hash === hash) return { ...prev, hash };
  // Prefer the source's own edit time, so a deploy that cannot save the ledger repeats the same date.
  const dateModified = later(source.edited, prev.dateModified) ? source.edited : later(today, prev.dateModified) ? today : prev.dateModified;
  return { hash, datePublished: prev.datePublished ?? null, dateModified };
}
