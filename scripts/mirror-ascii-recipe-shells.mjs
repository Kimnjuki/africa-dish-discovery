/**
 * Copy accented recipe SEO shells to ASCII-canonical paths (T-A2).
 * nginx serves /recipe/* only from seo-root shells (no SPA fallback),
 * so ASCII winners must exist as real directories after accented → ASCII 301.
 *
 * node scripts/mirror-ascii-recipe-shells.mjs
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NON_ASCII_ALIAS_PAIRS } from "../src/lib/recipeSlugAliases.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const recipeRoot = join(root, "public", "recipe");

let mirrored = 0;
let skipped = 0;

for (const [accented, ascii] of NON_ASCII_ALIAS_PAIRS) {
  const fromDir = join(recipeRoot, accented);
  const toDir = join(recipeRoot, ascii);
  const fromIndex = join(fromDir, "index.html");
  if (!existsSync(fromIndex)) {
    skipped += 1;
    continue;
  }
  mkdirSync(toDir, { recursive: true });
  cpSync(fromDir, toDir, { recursive: true });

  const toIndex = join(toDir, "index.html");
  if (existsSync(toIndex)) {
    let html = readFileSync(toIndex, "utf8");
    const encFrom = encodeURI(`/recipe/${accented}`);
    const encTo = `/recipe/${ascii}`;
    html = html
      .replaceAll(`https://www.ladhaquest.com/recipe/${accented}`, `https://www.ladhaquest.com${encTo}`)
      .replaceAll(`https://www.ladhaquest.com${encFrom}`, `https://www.ladhaquest.com${encTo}`)
      .replaceAll(`/recipe/${accented}`, encTo)
      .replaceAll(encFrom, encTo);
    writeFileSync(toIndex, html);
  }
  mirrored += 1;
}

console.log(`Mirrored ${mirrored} ASCII recipe shells (${skipped} missing source shells)`);
