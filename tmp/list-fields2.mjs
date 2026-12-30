import { readFileSync, writeFileSync } from "node:fs";
const M = new Map(JSON.parse(readFileSync("tmp/recipes-full.json", "utf8")).map((r) => [r.slug, r]));
const log = JSON.parse(readFileSync("output/thin-recipe-rewrites-2026-12-29.json", "utf8"));
const old = readFileSync("output/indexnow-recipe-fields-2026-12-29.txt", "utf8").trim().split("\n");
const u = new Set(old); for (const s of Object.keys(log)) if (M.get(s) && !M.get(s).noindex) u.add(`https://www.ladhaquest.com/recipe/${s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`);
writeFileSync("output/indexnow-recipe-fields-2026-12-29.txt", [...u].join("\n") + "\n"); console.log("logged", Object.keys(log).length, "urls", u.size);
let bad = 0; for (const s of Object.keys(log)) { const r = M.get(s); if (!r || r.steps.length < 4 || r.ingredients.length < 1) { bad++; console.log("bad", s); } } console.log("bad rows", bad);
