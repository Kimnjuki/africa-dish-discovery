// node bundle.mjs <distdir> : bytes per source group for the chunks a recipe page loads (needs sourcemaps)
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createRequire } from "node:module";
const require = createRequire(new URL("../../package.json", import.meta.url));
const { TraceMap, eachMapping } = require("@jridgewell/trace-mapping");
const d = process.argv[2] + "/assets/";
const names = readdirSync(d).filter((f) => f.endsWith(".js"));
const main = readFileSync(process.argv[2] + "/index.html", "utf8").match(/\/assets\/(index-[^"]+\.js)/)[1];
const mainCode = readFileSync(d + main, "utf8");
const entry = names.find((n) => n.startsWith("RecipeDetail-") && mainCode.includes(n));
const seen = new Set([main, entry]);
for (const n of seen) for (const [, x] of readFileSync(d + n, "utf8").matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) seen.add(x);
let raw = 0, gz = 0;
for (const n of seen) { const b = readFileSync(d + n); raw += b.length; gz += gzipSync(b).length; }
console.log("recipe page JS:", seen.size, "files", Math.round(raw / 1024), "KB raw", Math.round(gz / 1024), "KB gzip; main", main);
for (const n of [main, entry]) {
  const lines = readFileSync(d + n, "utf8").split("\n"), t = new TraceMap(readFileSync(d + n + ".map", "utf8")), by = {};
  let prev = null;
  const add = (p, end) => { if (p?.source) { const k = p.source.includes("node_modules") ? "npm " + p.source.split("node_modules/").pop().split("/").slice(0, p.source.split("node_modules/").pop().startsWith("@") ? 2 : 1).join("/") : p.source.replace(/^(\.\.\/)+/, ""); by[k] = (by[k] || 0) + Math.max(0, end - p.generatedColumn); } };
  eachMapping(t, (m) => { if (prev) add(prev, prev.generatedLine === m.generatedLine ? m.generatedColumn : lines[prev.generatedLine - 1].length); prev = m; });
  console.log("\n" + n); Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 22).forEach(([k, v]) => console.log(String(Math.round(v / 1024)).padStart(5), "KB", k));
}
