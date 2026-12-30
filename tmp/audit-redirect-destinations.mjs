import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");
const missing = [];
const country = [];
const identity = [];

function check(from, to, source) {
  if (from === to) identity.push({ source, from, to });
  if (to.startsWith("/country/") || to === "/countries") {
    if (!from.includes("stuffed-grape-leaves-sy")) country.push({ source, from, to });
    return;
  }
  if (!to.startsWith("/recipe/")) return;
  const slug = to.slice("/recipe/".length);
  if (!existsSync(resolve(root, "public/recipe", slug, "index.html"))) {
    missing.push({ source, from, to });
  }
}

for (const [from, to] of SOFT404_PATH_REDIRECTS) check(from, to, "soft404");
for (const header of [
  "map $lq_dish_path $lq_dish_recipe_redirect {",
  "map $lq_dish_path $lq_soft404_redirect {",
  "map $lq_recipe_alias_path $lq_recipe_alias_redirect {",
]) {
  const block = nginx.split(header)[1]?.split(/\r?\nmap /)[0] || "";
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s+(\/\S+)\s+(\/\S+);/);
    if (m) check(m[1], m[2], header);
  }
}

const uniq = (rows) => {
  const seen = new Set();
  return rows.filter((r) => {
    const k = `${r.from}=>${r.to}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

console.log(
  JSON.stringify(
    {
      missing: uniq(missing).length,
      country: uniq(country).length,
      identity: uniq(identity).length,
      missingSample: uniq(missing).slice(0, 30),
      countrySample: uniq(country).slice(0, 20),
      identitySample: uniq(identity).slice(0, 20),
    },
    null,
    2
  )
);
