/**
 * Screens cultural-context text against the Wikipedia articles each recipe cites.
 * Flags claims for a human to check; it changes nothing and proves nothing false.
 * Usage: node scripts/cultural-context-audit.mjs
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { namedSources } from "../src/lib/publishGate.mjs";
import { indexableRecipes, root, toCsv } from "./lib-seo-worklist.mjs";

const fold = (s) => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const wikiTitle = (u) => { const m = String(u || "").match(/^https?:\/\/en\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/); try { return m ? decodeURIComponent(m[1]).replace(/_/g, " ") : null; } catch { return null; } };

const items = indexableRecipes().filter((i) => i.recipe.history).map((i) => ({
  ...i, titles: namedSources(i.recipe.history_sources).map((s) => wikiTitle(s.url)).filter(Boolean),
}));
const wanted = [...new Set(items.flatMap((i) => i.titles))];
const text = new Map();
let next = 0;
async function worker() {
  while (next < wanted.length) {
    const t = wanted[next++];
    const u = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(t)}`;
    for (let a = 0; a < 4; a++) {
      const r = await fetch(u, { headers: { "User-Agent": "LadhaQuestContentAudit/1.0 (https://www.ladhaquest.com)" } }).catch(() => null);
      if (r?.ok) { const p = (await r.json()).query?.pages?.[0]; text.set(t, p?.missing ? null : ` ${fold(`${p?.title} ${p?.extract}`)} `); break; }
      await new Promise((s) => setTimeout(s, 2000 * (a + 1)));
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

const GENERIC = new Set("african africa west east north south southern northern central western eastern christmas ramadan eid muslim christian islamic european portuguese french british arab arabic indian god january february march april may june july august september october november december unesco independence day new year ocean river coast island islands sea lake valley mountains empire kingdom republic state city the and with stew soup rice chicken fish beef dish sauce bread salad grilled fried roasted spicy sweet traditional style".split(" "));
const rows = [];
for (const { slug, recipe, titles } of items) {
  if (!titles.length) continue;
  const known = titles.filter((t) => text.get(t));
  const missing = titles.filter((t) => text.get(t) === null);
  const body = known.map((t) => text.get(t)).join(" ");
  const has = (w) => body.includes(` ${w}`) || body.includes(w.replace(/s$/, ""));
  const own = new Set(fold(`${recipe.name} ${recipe.country}`).split(" "));
  const nameWords = fold(recipe.name.replace(/\(.*?\)/g, "")).split(" ").filter((w) => w.length > 3 && !GENERIC.has(w));
  const dishAbsent = body && nameWords.length > 0 && !nameWords.some(has);
  const terms = new Set();
  for (const sentence of recipe.history.split(/(?<=[.!?])\s+/)) {
    for (const m of sentence.matchAll(/(?<=[a-z,;] )(\p{Lu}\p{Ll}{2,}(?: \p{Lu}\p{Ll}{2,})*)/gu)) {
      const words = fold(m[1]).split(" ").filter((w) => w.length > 3 && !GENERIC.has(w) && !own.has(w));
      if (body && words.length && !words.some(has)) terms.add(m[1]);
    }
  }
  const years = body ? [...new Set(recipe.history.match(/\b1[0-9]{3}s?\b|\b\d{1,2}(?:st|nd|rd|th) century\b/g) || [])].filter((y) => !body.includes(fold(y).replace(/s$/, ""))) : [];
  if (!dishAbsent && !terms.size && !years.length && !missing.length) continue;
  rows.push({
    slug, name: recipe.name, country: recipe.country,
    priority: (dishAbsent ? 2 : 0) + Math.min(terms.size, 3) + years.length + missing.length * 2,
    dish_not_in_cited_source: dishAbsent ? "yes" : "",
    names_not_in_cited_source: [...terms].join("; "),
    dates_not_in_cited_source: years.join("; "),
    broken_citations: missing.join("; "),
    cited: titles.map((t) => `https://en.wikipedia.org/wiki/${t.replace(/ /g, "_")}`).join(" "),
  });
}
rows.sort((a, b) => b.priority - a.priority || a.slug.localeCompare(b.slug));
writeFileSync(resolve(root, "output/t02-cultural-context-audit.csv"), toCsv(rows));
console.log({ with_history: items.length, with_wikipedia: items.filter((i) => i.titles.length).length, articles: wanted.length, fetched: text.size, flagged: rows.length, dish_absent: rows.filter((r) => r.dish_not_in_cited_source).length, broken: rows.filter((r) => r.broken_citations).length });
