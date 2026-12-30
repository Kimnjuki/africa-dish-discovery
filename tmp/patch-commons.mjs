import { readFileSync, writeFileSync } from "node:fs";
const p = "tmp/commons-search.mjs";
let s = readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const a = "const pages = Object.values((await r.json()).query?.pages || {})";
if (s.includes(a)) {
  s = s.replace(a, () => "const j = await r.json(); if (j.error) { console.log(`   (${j.error.code}, waiting)`); await sleep(10000 * (i + 1)); continue; } const pages = Object.values(j.query?.pages || {})");
}
s = s.replace("ii.width < 640", "ii.width < 500");
// Save after every dish so an interrupted run keeps its results.
if (!s.includes("/*saved*/")) s = s.replace("  console.log(`\\n## ${slug}`);", () => '  /*saved*/ writeFileSync("tmp/commons.json", JSON.stringify(out, null, 1));\n  console.log(`\\n## ${slug}`);');
writeFileSync(p, s);
console.log("error handling:", s.includes("j.error"), "| saves per dish:", s.includes("/*saved*/"));
