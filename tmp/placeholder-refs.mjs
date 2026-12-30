import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const csv = readFileSync("output/placeholder-recipes-2026-12-29.csv", "utf8").trim().split(/\r?\n/);
console.log(csv[0]); console.log(csv[1]);
const parse = (l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"'));
const head = parse(csv[0]);
const rows = csv.slice(1).map((l) => Object.fromEntries(parse(l).slice(0, head.length).map((v, i) => [head[i], v])));
const actionCol = head.find((h) => /action/i.test(h)), slugCol = head.find((h) => /slug|url/i.test(h));
const tally = {}; for (const r of rows) tally[r[actionCol]] = (tally[r[actionCol]] || 0) + 1; console.log(tally);
const hide = rows.filter((r) => /hide/i.test(r[actionCol])).map((r) => r[slugCol].replace(/.*\//, ""));
console.log("hide", hide.length, hide.slice(0, 3));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = ["src/lib", "src/data", "src/components", "src/pages", "scripts"].filter(existsSync).flatMap(walk).filter((f) => /\.(ts|tsx|mjs|json)$/.test(f));
const hits = {};
for (const f of files) { const t = readFileSync(f, "utf8"); for (const s of hide) { const re = new RegExp(`(["'/])${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(["'])`); if (re.test(t)) (hits[f] ||= []).push(s); } }
for (const [f, s] of Object.entries(hits)) console.log(f, s.length, s.slice(0, 12).join(", "));
