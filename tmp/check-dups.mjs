/** Fails when one nginx map lists the same path twice. The same path in two different maps is fine. */
import { readFileSync } from "node:fs";

const conf = readFileSync("nginx.conf", "utf8");

for (const marker of ["BEGIN_AUTO_RECIPE_ALIAS_REDIRECTS", "BEGIN_SOFT404_PATH_FIXES"]) {
  if (!conf.includes(`# ${marker}`)) {
    console.error("missing marker", marker);
    process.exitCode = 1;
  }
}

let checked = 0;
for (const [, name, body] of conf.matchAll(/^\s*map\s+\S+\s+(\$\w+)\s*\{([\s\S]*?)^\s*\}/gm)) {
  const seen = new Set();
  const dups = [];
  for (const [, key] of body.matchAll(/^\s+(\/\S+|"[^"\n]+")\s+\S/gm)) {
    const k = key.replace(/^"|"$/g, "");
    if (seen.has(k)) dups.push(k);
    seen.add(k);
  }
  if (!seen.size) continue;
  checked++;
  console.log(name, "keys", seen.size, "dups", dups);
  if (dups.length) process.exitCode = 1;
}
if (!checked) {
  console.error("no nginx maps found");
  process.exitCode = 1;
}
