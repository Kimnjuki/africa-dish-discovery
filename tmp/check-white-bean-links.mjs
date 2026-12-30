import { readFileSync } from "node:fs";

for (const file of [
  "public/country/egypt/index.html",
  "public/collections/dishes-with-no-chilli/index.html",
  "public/recipe-index/index.html",
]) {
  const html = readFileSync(file, "utf8");
  console.log(file, html.includes("/recipe/white-bean-and-tomato-salad"));
}
