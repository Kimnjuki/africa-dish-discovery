import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const T = JSON.parse(readFileSync("tmp/thin.json", "utf8")); const M = new Map(JSON.parse(readFileSync("tmp/recipes-full.json", "utf8")).map((r) => [r.slug, r]));
const done = new Set([...readFileSync("scripts/data/thin-recipes/01-copied.txt", "utf8").matchAll(/^# (.+)$/gm)].map((m) => m[1].trim()));
const left = T.filter((r) => !done.has(r.slug)).map(({ kcal, ...r }) => ({ ...r, allergens: M.get(r.slug).allergen_tags || [], note: M.get(r.slug).safety_notes || undefined, about: (M.get(r.slug).summary || r.about).slice(0, 260) }));
const by = {}; for (const r of left) (by[r.country] ??= []).push(r);
const N = 14, size = left.length / N; const flat = Object.entries(by).sort((a, b) => b[1].length - a[1].length).flatMap(([, v]) => v.sort((a, b) => a.name.localeCompare(b.name)));
mkdirSync("tmp/thin-batches", { recursive: true });
for (let i = 0; i < N; i++) { const b = flat.slice(Math.round(i * size), Math.round((i + 1) * size)); const id = String(i + 2).padStart(2, "0"); writeFileSync(`tmp/thin-batches/${id}.json`, "[\n" + b.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n"); console.log(id, b.length, [...new Set(b.map((r) => r.country))].join(", ")); }
console.log("left", left.length);
