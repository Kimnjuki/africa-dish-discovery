/**
 * Apply GSC Not-found (404) soft/hard/alias maps from tmp/gsc-404-*.json
 *   node scripts/apply-gsc-404-fixes.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { recipeAliasRedirectTarget } from "../src/lib/recipeSlugAliases.mjs";
import {
  SOFT404_PATH_REDIRECTS,
  SOFT404_HARD_NOT_FOUND,
} from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

let soft = JSON.parse(readFileSync(resolve(root, "tmp/gsc-404-soft.json"), "utf8"));
let hard = JSON.parse(readFileSync(resolve(root, "tmp/gsc-404-hard.json"), "utf8"));
let aliases = JSON.parse(readFileSync(resolve(root, "tmp/gsc-404-aliases.json"), "utf8"));

// jollof-arancini is African-adjacent fusion — keep as alias, not hard404
hard = hard.filter((p) => !p.includes("jollof-arancini"));
aliases.push(["jollof-arancini-italy-nigeria", "jollof-rice-nigeria"]);
soft.push(
  ["/recipe/jollof-arancini-italy-nigeria", "/recipe/jollof-rice-nigeria"],
  ["/dish/jollof-arancini-italy-nigeria", "/recipe/jollof-rice-nigeria"],
  ["/story/jollof-arancini-italy-nigeria", "/recipe/jollof-rice-nigeria"]
);

const existingSoft = new Set(SOFT404_PATH_REDIRECTS.map(([f]) => f));
const existingHard = new Set(SOFT404_HARD_NOT_FOUND);
soft = soft.filter(([f, t]) => !existingSoft.has(f) && f !== t);
hard = hard.filter((p) => !existingHard.has(p));
aliases = aliases.filter(([l, w]) => l !== w && !recipeAliasRedirectTarget(l));

// Dedupe soft by from
const softMap = new Map(soft);
soft = [...softMap.entries()];

const marker = "GSC Not found (404) Dec 17";

// Aliases
const aliasPath = resolve(root, "src/lib/recipeSlugAliases.mjs");
let aliasSrc = readFileSync(aliasPath, "utf8");
if (!aliasSrc.includes(marker)) {
  const waveIdx = aliasSrc.indexOf("export const WAVE2_RECIPE_ALIAS_PAIRS");
  const closeIdx = aliasSrc.lastIndexOf("];", waveIdx);
  const insert =
    `  // ${marker} — African near-dupes / country variants\n` +
    aliases.map(([l, w]) => `  ["${l}", "${w}"],`).join("\n") +
    "\n";
  aliasSrc = aliasSrc.slice(0, closeIdx) + insert + aliasSrc.slice(closeIdx);
  writeFileSync(aliasPath, aliasSrc);
  console.log(`aliases +${aliases.length}`);
} else {
  console.log("aliases already applied");
}

// Soft404
const softPath = resolve(root, "src/lib/soft404PathRedirects.mjs");
let softSrc = readFileSync(softPath, "utf8");
if (!softSrc.includes(`${marker} — African 404`)) {
  const hardExport = "export const SOFT404_HARD_NOT_FOUND";
  const hardPos = softSrc.indexOf(hardExport);
  const arrayClose = softSrc.lastIndexOf("];", hardPos);
  const softLines = soft.map(([f, t]) => `  ["${f}", "${t}"],`).join("\n");
  softSrc =
    softSrc.slice(0, arrayClose) +
    `  // ${marker} — African 404 → winners / country hubs\n` +
    softLines +
    "\n" +
    softSrc.slice(arrayClose);
  console.log(`soft +${soft.length}`);
} else {
  console.log("soft already applied");
}

if (!softSrc.includes(`${marker} — junk`)) {
  const hardArrStart = softSrc.indexOf("export const SOFT404_HARD_NOT_FOUND");
  const bracket = softSrc.indexOf("[", hardArrStart);
  const hardArrClose = softSrc.indexOf("];", bracket);
  // also hard404 dish/story for recipe junk
  const hardExtra = new Set(hard);
  for (const p of hard) {
    const slug = p.split("/").pop();
    if (p.startsWith("/recipe/")) {
      hardExtra.add(`/dish/${slug}`);
      hardExtra.add(`/story/${slug}`);
    }
  }
  const hardLines = [...hardExtra]
    .sort()
    .map((p) => `  "${p}",`)
    .join("\n");
  softSrc =
    softSrc.slice(0, hardArrClose) +
    `  // ${marker} — junk / truncations\n` +
    hardLines +
    "\n" +
    softSrc.slice(hardArrClose);
  console.log(`hard +${hardExtra.size}`);
} else {
  console.log("hard already applied");
}

writeFileSync(softPath, softSrc);

const winners = [
  ...new Set([
    ...aliases.map(([, w]) => `https://www.ladhaquest.com/recipe/${w}`),
    ...soft
      .map(([, t]) => t)
      .filter((t) => t.startsWith("/recipe/") || t.startsWith("/country/"))
      .map((t) => `https://www.ladhaquest.com${t}`),
  ]),
].sort();
writeFileSync(
  resolve(root, "tmp/gsc-404-winners-indexnow.txt"),
  winners.join("\n") + "\n"
);
console.log(`winners ${winners.length}`);
