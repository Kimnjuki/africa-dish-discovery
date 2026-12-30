import { readFileSync, writeFileSync } from "node:fs";
function edit(file, pairs) {
  let src = readFileSync(file, "utf8");
  const crlf = src.includes("\r\n");
  src = src.replace(/\r\n/g, "\n");
  for (const [from, to] of pairs) {
    const n = src.split(from).length - 1;
    if (n !== 1) throw new Error(`${file}: expected 1 match, got ${n} for:\n${from}`);
    src = src.replace(from, () => to);
  }
  writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src);
}
edit("src/lib/seoDescription.mjs", [
  ["/** Import-time summary that says nothing about the dish. */\nconst PLACEHOLDER_SUMMARY = /ingredients, method, and serving notes for this traditional preparation/i;",
   "/** Import-time summary that says nothing about the dish (\"X from Y: ingredients, method, and serving notes…\"). */\nconst PLACEHOLDER_SUMMARY = /^[^.:]+: ingredients, method, and serving notes\\b/i;"],
  ["clipToSentences(asSentence(source || `${dish} is a traditional dish${from}`), RECIPE_DESC_MAX)",
   "clipToSentences(\n    asSentence(\n      source ||\n        `How to make ${dish}${from} at home: full ingredient list, step-by-step method, cooking times, and serving tips`\n    ),\n    RECIPE_DESC_MAX\n  )"],
  ["/\\bingredients\\b|\\bmethod\\b/i.test(base)", "/\\bmethod\\b|\\bingredients(?:[,:]| and\\b)/i.test(base)"],
  ["/\\bprep \\d|", "/\\bprep (?:time )?\\d|"],
  ["`Prep ${formatMinutes(prep)}, cook ${formatMinutes(cook)}.`] : []),",
   "`Prep ${formatMinutes(prep)}, cook ${formatMinutes(cook)}.`,\n                    `Prep time ${formatMinutes(prep)}, cook time ${formatMinutes(cook)}.`,\n                  ]\n                : []),"],
  ["...(prep && cook ? [", "...(prep && cook\n                ? [\n                    "],
  ["`About ${calories} kcal each.`", "`~${calories} kcal per serving.`"],
  ["!servings || /\\bserves \\d/i", "!servings || /\\bserves \\d|\\bmakes \\d+ servings/i"],
]);
edit("src/lib/recipeSeoOverrides.mjs", [
  ["niter kibbeh. Ingredients, method, and how to serve with injera.", "niter kibbeh. Ingredients, method, and serving with injera."],
]);
