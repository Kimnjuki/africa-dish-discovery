import { readFileSync } from "node:fs";

const conf = readFileSync("nginx.conf", "utf8");

function checkMap(name, startMarker, endMarker) {
  const i = conf.indexOf(startMarker);
  const j = conf.indexOf(endMarker);
  if (i < 0 || j < 0) {
    console.error("missing markers", name);
    process.exitCode = 1;
    return;
  }
  const block = conf.slice(i, j);
  const keys = [];
  for (const line of block.split("\n")) {
    const m = line.match(/^\s+(\/[\w./%-]+)\s+/);
    if (m) keys.push(m[1]);
  }
  const seen = new Set();
  const dups = [];
  for (const k of keys) {
    if (seen.has(k)) dups.push(k);
    seen.add(k);
  }
  console.log(name, "keys", keys.length, "unique", seen.size, "dups", dups);
  if (dups.length) process.exitCode = 1;
}

checkMap("alias", "# BEGIN_AUTO_RECIPE_ALIAS_REDIRECTS", "# END_AUTO_RECIPE_ALIAS_REDIRECTS");
checkMap("soft404", "# BEGIN_SOFT404_PATH_FIXES", "# END_SOFT404_PATH_FIXES");
