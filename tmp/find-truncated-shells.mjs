import { execSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

function dirs(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

const report = {};
for (const kind of ["recipe", "dish", "story"]) {
  const names = dirs(`public/${kind}`);
  const truncated = [];
  for (const name of names) {
    const longer = names.filter(
      (other) => other !== name && other.startsWith(name) && /[^\x00-\x7F]/.test(other)
    );
    if (longer.length) truncated.push({ name, longer });
  }
  report[kind] = truncated;
}

const paths = readFileSync("tmp/schema-commit-paths.txt", "utf8")
  .split(/\r?\n/)
  .filter(Boolean);
const drop = new Set();
for (const kind of ["recipe", "dish", "story"]) {
  for (const item of report[kind]) {
    drop.add(`public/${kind}/${item.name}/index.html`);
  }
}
const kept = paths.filter((p) => !drop.has(p));
writeFileSync("tmp/schema-commit-paths.txt", `${kept.join("\n")}\n`);
console.log(JSON.stringify({ report, dropped: [...drop], kept: kept.length }, null, 2));
