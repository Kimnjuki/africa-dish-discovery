import { readFileSync, writeFileSync } from "node:fs";
const p = "scripts/data/maghreb-recipes-2026-12.mjs";
let s = readFileSync(p, "utf8");
for (const [a, b] of [
  ["in a sauce made silky by its own gelatine.", "in a sauce turned rich and silky by its own gelatine."],
  ["large rings of soft yeast dough, fried to order and rolled in sugar.", "large rings of soft yeast dough, fried to order and rolled in sugar while hot."],
  ["salt and olive oil into a thick, fragrant paste.", "salt and olive oil into a thick, fiery, fragrant paste."],
  ["fried crisp and eaten hot in bread or with a salad.", "fried crisp and eaten hot in bread or beside a fresh salad."],
  ["toasted seeds and hazelnuts ground smooth, warmed with butter and honey.", "toasted seeds and hazelnuts ground smooth, then gently warmed with butter and honey."],
]) { if (s.split(a).length !== 2) throw new Error(a); s = s.replace(a, b); }
writeFileSync(p, s);
const { RECIPES } = await import(`../${p}?v=2`);
for (const k of ["harqma", "bambalouni", "harissa", "maakouda", "zrir"]) console.log(k, RECIPES[k].summary.length);
