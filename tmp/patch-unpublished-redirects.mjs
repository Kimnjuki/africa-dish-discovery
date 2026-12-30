import { readFileSync, writeFileSync } from "node:fs";

const p = "src/lib/soft404PathRedirects.mjs";
let s = readFileSync(p, "utf8");
const reps = [
  [
    '["/dish/maharage-ya-nazi-tanzania", "/recipe/maharage-ya-nazi-tanzania"]',
    '["/dish/maharage-ya-nazi-tanzania", "/country/tanzania"],\n  ["/story/maharage-ya-nazi-tanzania", "/country/tanzania"],\n  ["/recipe/maharage-ya-nazi-tanzania", "/country/tanzania"]',
  ],
  [
    '["/dish/cassava-leaves-uganda", "/recipe/cassava-leaves-uganda"]',
    '["/dish/cassava-leaves-uganda", "/country/uganda"],\n  ["/story/cassava-leaves-uganda", "/country/uganda"],\n  ["/recipe/cassava-leaves-uganda", "/country/uganda"]',
  ],
  [
    '["/dish/pan-fried-groundnuts-uganda", "/recipe/pan-fried-groundnuts-uganda"]',
    '["/dish/pan-fried-groundnuts-uganda", "/country/uganda"],\n  ["/story/pan-fried-groundnuts-uganda", "/country/uganda"],\n  ["/recipe/pan-fried-groundnuts-uganda", "/country/uganda"]',
  ],
  ['["/dish/palm-wine-cameroon", "/recipe/palm-wine-central-africa"]', '["/dish/palm-wine-cameroon", "/country/cameroon"]'],
  [
    '["/dish/palm-wine-central-african-republic", "/recipe/palm-wine-central-africa"]',
    '["/dish/palm-wine-central-african-republic", "/country/central-african-republic"]',
  ],
  ['["/dish/palm-wine-gabon", "/recipe/palm-wine-central-africa"]', '["/dish/palm-wine-gabon", "/country/gabon"]'],
  [
    '["/dish/palm-wine-republic-of-the-congo", "/recipe/palm-wine-central-africa"]',
    '["/dish/palm-wine-republic-of-the-congo", "/country/republic-of-the-congo"]',
  ],
  [
    '["/dish/palm-wine-sao-tome-and-principe", "/recipe/palm-wine-central-africa"]',
    '["/dish/palm-wine-sao-tome-and-principe", "/country/sao-tome-and-principe"]',
  ],
];

for (const [from, to] of reps) {
  if (!s.includes(from)) {
    console.log("MISSING", from);
    continue;
  }
  s = s.replace(from, to);
  console.log("OK", from);
}
writeFileSync(p, s);
console.log("wrote", s.length);
