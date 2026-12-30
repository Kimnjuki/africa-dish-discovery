import { readFileSync } from "node:fs";
import { SOFT404_PATH_REDIRECTS } from "../src/lib/soft404PathRedirects.mjs";

const nginx = readFileSync("nginx.conf", "utf8");
const dishMap = nginx.match(/map \$lq_dish_path \$lq_dish_recipe_redirect \{([\s\S]*?)\n\}/)?.[1] || "";
const dishCountry = [];
for (const line of dishMap.split("\n")) {
  const m = line.match(/^\s+(\/(?:dish|story)\/\S+)\s+(\/\S+);/);
  if (m && m[2].startsWith("/country/")) dishCountry.push([m[1], m[2]]);
}
const softCountry = SOFT404_PATH_REDIRECTS.filter(([, to]) => to.startsWith("/country/") || to === "/countries");
console.log(JSON.stringify({
  dishMapCountry: dishCountry.length,
  dishOnly: dishCountry.filter(([from]) => from.startsWith("/dish/")).length,
  softCountry: softCountry.length,
  softDishCountry: softCountry.filter(([from]) => from.startsWith("/dish/")).length,
  sampleDishMap: dishCountry.filter(([from]) => from.startsWith("/dish/")).slice(0, 40),
  sampleSoft: softCountry.filter(([from]) => from.startsWith("/dish/")).slice(0, 40),
}, null, 2));
