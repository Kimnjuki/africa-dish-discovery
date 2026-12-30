import { readFileSync, writeFileSync } from "node:fs";
const f = "tmp/bing-dec29-apply-edits.mjs";
let s = readFileSync(f, "utf8");
for (const [a, b] of [
  ["Biltong Recipe — South African Dried Beef", "Biltong Recipe — South Africa | LadhaQuest"],
  ["Cassava Leaves Recipe — Uganda", "Cassava Leaves Recipe — Uganda | LadhaQuest"],
  ["Slaai Recipe — Eswatini Cabbage Relish", "Slaai Recipe — Eswatini | LadhaQuest"],
  ["Mashed Sweet Potatoes Recipe — Uganda", "Mashed Sweet Potatoes (Batata) Recipe — Uganda | LadhaQuest"],
  ["Boerewors Recipe — South African Sausage", "Boerewors Recipe — South Africa | LadhaQuest"],
  ["Chin Chin Recipe — Crunchy Nigerian Snack", "Chin Chin Recipe — Nigeria | LadhaQuest"],
]) {
  if (s.split(`"${a}"`).length !== 2) throw new Error(a);
  s = s.replace(`"${a}"`, `"${b}"`);
}
writeFileSync(f, s);
await import("./bing-dec29-apply-edits.mjs");
