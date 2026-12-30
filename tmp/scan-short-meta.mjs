import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve("public");

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name === "index.html") acc.push(full);
  }
  return acc;
}

const buckets = { hub: 0, recipe: 0, dish: 0, country: 0, other: 0 };
const short = [];
for (const file of walk(root)) {
  const rel =
    file.slice(root.length).replace(/\\/g, "/").replace(/\/index\.html$/, "") || "/";
  const html = readFileSync(file, "utf8");
  const match = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const desc = match ? match[1] : "";
  if (desc.length >= 120) continue;
  let bucket = "other";
  if (rel.startsWith("/dish")) bucket = "dish";
  else if (rel.startsWith("/recipe/")) bucket = "recipe";
  else if (rel.startsWith("/country/")) bucket = "country";
  else bucket = "hub";
  buckets[bucket] += 1;
  if (bucket !== "dish" && short.length < 40) short.push(`${rel} (${desc.length}) ${desc}`);
}

console.log(JSON.stringify({ buckets, short }, null, 2));
