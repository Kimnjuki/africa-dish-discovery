import { readFileSync } from "node:fs";
const nginx = readFileSync("nginx.conf", "utf8");
const hits = [];
for (const line of nginx.split(/\r?\n/)) {
  const m = line.match(/^\s+(\/(?:dish|story|recipe)\/\S+)\s+(\/(?:country\/\S+|countries));/);
  if (m) hits.push(`${m[1]} -> ${m[2]}`);
}
console.log("count", hits.length);
console.log(hits.slice(0, 40).join("\n"));
