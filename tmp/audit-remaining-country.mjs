import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nginx = readFileSync(resolve(root, "nginx.conf"), "utf8");

function extractMap(name) {
  const m = nginx.match(new RegExp(`map \\$lq_dish_path \\$${name} \\{([\\s\\S]*?)\\n\\}`));
  const out = [];
  for (const line of (m?.[1] || "").split("\n")) {
    const row = line.match(/^\s+(\/(?:dish|story|recipe)\/\S+)\s+(\/\S+);/);
    if (row) out.push(row);
  }
  return out;
}

const dish = extractMap("lq_dish_recipe_redirect");
const soft = extractMap("lq_soft404_redirect");
const countryDish = dish.filter(([, to]) => to.startsWith("/country/") || to === "/countries");
const countrySoftNginx = soft.filter(([, to]) => to.startsWith("/country/") || to === "/countries");
const countrySoftSrc = SOFT404_PATH_REDIRECTS.filter(
  ([, to]) => to.startsWith("/country/") || to === "/countries"
);
const identitySoft = SOFT404_PATH_REDIRECTS.filter(([from, to]) => from === to);
const accentSoft = SOFT404_PATH_REDIRECTS.filter(([, to]) => /[^\x00-\x7F]/.test(to));

const remainingSoftSlugs = [
  ...new Set(countrySoftSrc.map(([from]) => from.replace(/^\/(?:dish|story|recipe)\//, ""))),
].sort();

const shellsMissing = [];
for (const slug of remainingSoftSlugs) {
  const shell = existsSync(resolve(root, "public/recipe", slug, "index.html"));
  if (shell) shellsMissing.push(slug);
}

console.log(
  JSON.stringify(
    {
      dishCountry: countryDish.length,
      softNginxCountry: countrySoftNginx.length,
      softSrcCountry: countrySoftSrc.length,
      identitySoft: identitySoft.length,
      accentSoft: accentSoft.length,
      remainingSoftSlugs: remainingSoftSlugs.length,
      remainingWithShell: shellsMissing,
      identitySamples: identitySoft.slice(0, 20),
      accentSamples: accentSoft.slice(0, 20),
      remainingSoftSlugsList: remainingSoftSlugs,
    },
    null,
    2
  )
);
