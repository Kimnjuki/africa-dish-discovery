/**
 * Apply verified GSC Duplicate-canonical soft404 / hard404 / recipe aliases.
 *   node scripts/apply-gsc-duplicate-canonical-fixes.mjs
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

let soft = JSON.parse(
  readFileSync(resolve(root, "tmp/gsc-dup-new-soft404.json"), "utf8")
).map(([f, t]) => [f, t === "/recipe/red-red-ghana" ? "/country/ghana" : t]);

const hard = JSON.parse(
  readFileSync(resolve(root, "tmp/gsc-dup-new-hard404.json"), "utf8")
);

const aliases = JSON.parse(
  readFileSync(resolve(root, "tmp/gsc-dup-new-aliases.json"), "utf8")
).filter(([loser]) => !recipeAliasRedirectTarget(loser));

const existingSoft = new Set(SOFT404_PATH_REDIRECTS.map(([f]) => f));
const existingHard = new Set(SOFT404_HARD_NOT_FOUND);
soft = soft.filter(([f, t]) => !existingSoft.has(f) && f !== t);
const hardNew = hard.filter((p) => !existingHard.has(p));

// Patch recipe aliases
const aliasPath = resolve(root, "src/lib/recipeSlugAliases.mjs");
let aliasSrc = readFileSync(aliasPath, "utf8");
const waveIdx = aliasSrc.indexOf("export const WAVE2_RECIPE_ALIAS_PAIRS");
if (waveIdx < 0) throw new Error("WAVE2 marker missing");
const closeIdx = aliasSrc.lastIndexOf("];", waveIdx);
if (aliasSrc.includes("GSC Duplicate canonical Dec 17 — African near-dupes")) {
  console.log("aliases already applied");
} else {
  const insert =
    "  // GSC Duplicate canonical Dec 17 — African near-dupes\n" +
    aliases.map(([l, w]) => `  ["${l}", "${w}"],`).join("\n") +
    "\n";
  aliasSrc = aliasSrc.slice(0, closeIdx) + insert + aliasSrc.slice(closeIdx);
  writeFileSync(aliasPath, aliasSrc);
  console.log(`aliases inserted: ${aliases.length}`);
}

// Patch soft404 redirects
const softPath = resolve(root, "src/lib/soft404PathRedirects.mjs");
let softSrc = readFileSync(softPath, "utf8");

if (!softSrc.includes("GSC Duplicate canonical Dec 17 — African shells")) {
  const hardExport = "export const SOFT404_HARD_NOT_FOUND";
  const hardPos = softSrc.indexOf(hardExport);
  if (hardPos < 0) throw new Error("hard export missing");
  const arrayClose = softSrc.lastIndexOf("];", hardPos);
  const softLines = soft.map(([f, t]) => `  ["${f}", "${t}"],`).join("\n");
  softSrc =
    softSrc.slice(0, arrayClose) +
    "  // GSC Duplicate canonical Dec 17 — African shells / egypt-mina / orphan hubs\n" +
    softLines +
    "\n" +
    softSrc.slice(arrayClose);
  console.log(`soft redirects inserted: ${soft.length}`);
} else {
  console.log("soft redirects already applied");
}

if (!softSrc.includes("GSC Duplicate canonical Dec 17 — non-African / soup-soup junk")) {
  const hardArrStart = softSrc.indexOf("export const SOFT404_HARD_NOT_FOUND");
  const bracket = softSrc.indexOf("[", hardArrStart);
  const hardArrClose = softSrc.indexOf("];", bracket);
  const hardLines = hardNew.map((p) => `  "${p}",`).join("\n");
  softSrc =
    softSrc.slice(0, hardArrClose) +
    "  // GSC Duplicate canonical Dec 17 — non-African / soup-soup junk\n" +
    hardLines +
    "\n" +
    softSrc.slice(hardArrClose);
  console.log(`hard404 inserted: ${hardNew.length}`);
} else {
  console.log("hard404 already applied");
}

writeFileSync(softPath, softSrc);
writeFileSync(resolve(root, "tmp/gsc-dup-new-soft404.json"), JSON.stringify(soft, null, 2));
writeFileSync(
  resolve(root, "tmp/gsc-dup-african-winners-indexnow.txt"),
  [
    ...new Set(
      [
        ...aliases.map(([, w]) => `https://www.ladhaquest.com/recipe/${w}`),
        ...soft
          .map(([, t]) => t)
          .filter((t) => t.startsWith("/recipe/") || t.startsWith("/country/"))
          .map((t) => `https://www.ladhaquest.com${t}`),
      ].filter((u) => !/egypt-mina|soup-soup/i.test(u))
    ),
  ]
    .sort()
    .join("\n") + "\n"
);
console.log("done");
