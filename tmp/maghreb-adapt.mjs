import { readFileSync, writeFileSync } from "node:fs";
const log = 'readFileSync("output/placeholder-recipe-fixes-2026-12-29.json", "utf8")';
const shim = 'JSON.stringify((({ plans }) => ({ changes: plans.map((p) => ({ slug: p.slug, before: p.before.recipe, after: p.after })), structured: plans }))(JSON.parse(readFileSync("output/maghreb-recipe-rewrites-2026-12-29.json", "utf8"))))';
for (const n of ["verify-db", "audit"]) {
  const s = readFileSync(`tmp/placeholder-${n}.mjs`, "utf8");
  if (!s.includes(log)) throw new Error(n);
  writeFileSync(`tmp/maghreb-${n}.mjs`, s.replace(log, () => shim).replace("tmp/placeholder-indexnow.txt", "tmp/maghreb-indexnow.txt"));
}
